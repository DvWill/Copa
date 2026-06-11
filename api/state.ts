import { neon } from "@neondatabase/serverless"
import { randomUUID } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"

import type { BettingState, Game, GameStatus } from "../src/types/betting"

const stateId = "default"
const maxBodySize = 1024 * 1024

let sqlClient: ReturnType<typeof neon> | null = null
let schemaPromise: Promise<void> | null = null

function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ""
  )
}

function getSql() {
  const databaseUrl = getDatabaseUrl()

  if (!databaseUrl) {
    throw new Error("Configure DATABASE_URL na Vercel.")
  }

  sqlClient ??= neon(databaseUrl)
  return sqlClient
}

async function ensureSchema() {
  schemaPromise ??= (async () => {
    const sql = getSql()

    await sql`
      create table if not exists copa_state (
        id text primary key,
        initial_input text not null default '',
        games jsonb not null default '[]'::jsonb,
        updated_at timestamptz not null default now()
      )
    `
  })()

  return schemaPromise
}

function sendJson(response: ServerResponse, statusCode: number, payload: unknown) {
  response.statusCode = statusCode
  response.setHeader("content-type", "application/json; charset=utf-8")
  response.setHeader("cache-control", "no-store")
  response.end(JSON.stringify(payload))
}

function normalizeStatus(status: unknown): GameStatus {
  return status === "won" || status === "lost" ? status : "pending"
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function normalizeGame(value: unknown): Game {
  const input = typeof value === "object" && value !== null ? (value as Partial<Game>) : {}

  return {
    id: normalizeText(input.id) || randomUUID(),
    data: normalizeText(input.data),
    horario: normalizeText(input.horario),
    jogo: normalizeText(input.jogo),
    vencedor: normalizeText(input.vencedor),
    odd: normalizeText(input.odd),
    placar: normalizeText(input.placar),
    status: normalizeStatus(input.status),
  }
}

function normalizeState(value: unknown): BettingState {
  const input =
    typeof value === "object" && value !== null ? (value as Partial<BettingState>) : {}

  return {
    initialInput: normalizeText(input.initialInput),
    games: Array.isArray(input.games) ? input.games.map(normalizeGame) : [],
  }
}

async function readBody(request: IncomingMessage) {
  let body = ""

  for await (const chunk of request) {
    body += chunk

    if (body.length > maxBodySize) {
      throw new Error("Corpo da requisicao muito grande.")
    }
  }

  return body
}

async function readState(): Promise<BettingState> {
  const sql = getSql()
  const rows = (await sql`
    select initial_input, games
    from copa_state
    where id = ${stateId}
    limit 1
  `) as Array<{ initial_input: unknown; games: unknown }>

  if (!rows.length) {
    return { initialInput: "", games: [] }
  }

  return normalizeState({
    initialInput: rows[0]?.initial_input,
    games: rows[0]?.games,
  })
}

async function saveState(state: BettingState): Promise<BettingState> {
  const sql = getSql()
  const normalizedState = normalizeState(state)

  await sql`
    insert into copa_state (id, initial_input, games, updated_at)
    values (
      ${stateId},
      ${normalizedState.initialInput},
      ${JSON.stringify(normalizedState.games)}::jsonb,
      now()
    )
    on conflict (id) do update set
      initial_input = excluded.initial_input,
      games = excluded.games,
      updated_at = now()
  `

  return normalizedState
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  try {
    await ensureSchema()

    if (request.method === "GET") {
      sendJson(response, 200, await readState())
      return
    }

    if (request.method === "PUT") {
      const body = await readBody(request)
      const parsed = body ? JSON.parse(body) : {}

      sendJson(response, 200, await saveState(parsed))
      return
    }

    sendJson(response, 405, { error: "Metodo nao permitido." })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado."
    const statusCode = message === "Corpo da requisicao muito grande." ? 413 : 500

    sendJson(response, statusCode, { error: message })
  }
}
