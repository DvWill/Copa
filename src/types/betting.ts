export type GameStatus = "pending" | "won" | "lost"

export type Game = {
  id: string
  data: string
  horario: string
  jogo: string
  vencedor: string
  odd: string
  placar: string
  status: GameStatus
}

export type GameDraft = Omit<Game, "id" | "placar" | "status"> &
  Partial<Pick<Game, "placar" | "status">>

export type CascadeRow = Game & {
  position: number
  oddValue: number
  accumulated: number
  currentReturn: number
  isOddInvalid: boolean
}

export type CascadeSummary = {
  initialValue: number
  gameCount: number
  oddTotal: number
  potentialReturn: number
  potentialProfit: number
  currentReturn: number
  currentProfit: number
  wonCount: number
  lostCount: number
  pendingCount: number
  settledCount: number
  accuracyRate: number
  ticketStatus: "empty" | "open" | "lost" | "won"
  rows: CascadeRow[]
}

export type BettingState = {
  initialInput: string
  games: Game[]
}
