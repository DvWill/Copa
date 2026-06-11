import type { CascadeRow, CascadeSummary, Game, GameStatus } from "@/types/betting"

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const oddFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const invalidDateTimeKey = Number.MAX_SAFE_INTEGER

function parseDecimal(input: string): number {
  const value = input
    .trim()
    .replace(/[^\d,.-]/g, "")
    .replace(/(?!^)-/g, "")

  if (!value || value === "-" || value === "," || value === ".") {
    return Number.NaN
  }

  const lastComma = value.lastIndexOf(",")
  const lastDot = value.lastIndexOf(".")
  const decimalSeparator = lastComma > lastDot ? "," : lastDot > -1 ? "." : ","
  const integerSeparator = decimalSeparator === "," ? "." : ","

  const normalized = value
    .replaceAll(integerSeparator, "")
    .replace(decimalSeparator, ".")

  return Number(normalized)
}

function roundMoney(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }

  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function parseCurrency(input: string): number {
  const parsed = parseDecimal(input)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

export function parseOdd(input: string): number {
  const parsed = parseDecimal(input)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

export function isOddInvalid(input: string): boolean {
  if (!input.trim()) {
    return false
  }

  const parsed = parseDecimal(input)
  return !Number.isFinite(parsed) || parsed <= 0
}

export function formatCurrencyBRL(value: number): string {
  return currencyFormatter.format(roundMoney(value))
}

export function formatOdd(value: number): string {
  return oddFormatter.format(Number.isFinite(value) ? value : 1)
}

export function formatPercent(value: number): string {
  return `${percentFormatter.format(Number.isFinite(value) ? value : 0)}%`
}

export function normalizeGameStatus(status: unknown): GameStatus {
  return status === "won" || status === "lost" ? status : "pending"
}

export function getGameStatusLabel(status: GameStatus): string {
  const labels: Record<GameStatus, string> = {
    pending: "Pendente",
    won: "Deu certo",
    lost: "Não deu",
  }

  return labels[status]
}

export function parseDateTime(data: string, horario: string): number {
  const dateMatch = data.trim().match(/^(\d{1,2})\/(\d{1,2})$/)
  const timeMatch = horario
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?:h|:)?(\d{0,2})$/)

  if (!dateMatch || !timeMatch) {
    return invalidDateTimeKey
  }

  const day = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const hour = Number(timeMatch[1])
  const minute = timeMatch[2] ? Number(timeMatch[2]) : 0

  if (
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return invalidDateTimeKey
  }

  return month * 31 * 24 * 60 + day * 24 * 60 + hour * 60 + minute
}

export function sortGamesByDateTime<T extends Game>(games: T[]): T[] {
  return games
    .map((game, index) => ({
      game,
      index,
      sortKey: parseDateTime(game.data, game.horario),
    }))
    .sort((left, right) => left.sortKey - right.sortKey || left.index - right.index)
    .map(({ game }) => game)
}

export function calculateCascade(initialValue: number, games: Game[]): CascadeSummary {
  let runningValue = initialValue
  let currentValue = initialValue
  let oddTotal = 1
  let hasLost = false
  let wonCount = 0
  let lostCount = 0
  let pendingCount = 0

  const rows: CascadeRow[] = sortGamesByDateTime(games).map((game, index) => {
    const oddValue = parseOdd(game.odd)
    const status = normalizeGameStatus(game.status)

    oddTotal *= oddValue
    runningValue *= oddValue

    if (status === "won") {
      wonCount += 1

      if (!hasLost) {
        currentValue *= oddValue
      }
    } else if (status === "lost") {
      lostCount += 1
      hasLost = true
      currentValue = 0
    } else {
      pendingCount += 1
    }

    return {
      ...game,
      status,
      position: index + 1,
      oddValue,
      accumulated: roundMoney(runningValue),
      currentReturn: roundMoney(hasLost ? 0 : currentValue),
      isOddInvalid: isOddInvalid(game.odd),
    }
  })

  const settledCount = wonCount + lostCount
  const currentReturn = rows.length ? roundMoney(hasLost ? 0 : currentValue) : roundMoney(initialValue)
  const currentProfit = rows.length ? roundMoney(currentReturn - initialValue) : 0

  return {
    initialValue: roundMoney(initialValue),
    gameCount: rows.length,
    oddTotal: Number.isFinite(oddTotal) ? oddTotal : 1,
    potentialReturn: rows.length ? roundMoney(runningValue) : roundMoney(initialValue),
    potentialProfit: rows.length ? roundMoney(runningValue - initialValue) : 0,
    currentReturn,
    currentProfit,
    wonCount,
    lostCount,
    pendingCount,
    settledCount,
    accuracyRate: settledCount ? (wonCount / settledCount) * 100 : 0,
    ticketStatus: !rows.length
      ? "empty"
      : lostCount > 0
        ? "lost"
        : pendingCount > 0
          ? "open"
          : "won",
    rows,
  }
}

function escapeCSV(value: string): string {
  return `"${value.replaceAll('"', '""')}"`
}

export function exportCSV(rows: CascadeRow[]): void {
  const header = [
    "Data",
    "Horário",
    "Jogo",
    "Palpite",
    "Odd",
    "Placar",
    "Resultado",
    "Potencial",
    "Retorno atual",
  ]
  const body = rows.map((row) =>
    [
      row.data,
      row.horario,
      row.jogo,
      row.vencedor,
      formatOdd(row.oddValue),
      row.placar,
      getGameStatusLabel(row.status),
      formatCurrencyBRL(row.accumulated),
      formatCurrencyBRL(row.currentReturn),
    ]
      .map(escapeCSV)
      .join(",")
  )

  const csv = [header.join(","), ...body].join("\r\n")
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = "aposta-acumulada.csv"
  link.click()
  URL.revokeObjectURL(url)
}
