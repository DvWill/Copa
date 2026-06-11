import type { BettingState } from "@/types/betting"

const stateEndpoint = "/api/state"

async function parseStateResponse(response: Response): Promise<BettingState> {
  let payload: Partial<BettingState> & { error?: string }

  try {
    payload = (await response.json()) as Partial<BettingState> & { error?: string }
  } catch {
    payload = {}
  }

  if (!response.ok) {
    throw new Error(payload.error || "Não foi possível sincronizar com o banco.")
  }

  return {
    initialInput: typeof payload.initialInput === "string" ? payload.initialInput : "",
    games: Array.isArray(payload.games) ? payload.games : [],
  }
}

export async function loadRemoteState(): Promise<BettingState> {
  const response = await fetch(stateEndpoint, {
    method: "GET",
    headers: { accept: "application/json" },
  })

  return parseStateResponse(response)
}

export async function saveRemoteState(state: BettingState): Promise<BettingState> {
  const response = await fetch(stateEndpoint, {
    method: "PUT",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify(state),
  })

  return parseStateResponse(response)
}
