import { useEffect, useMemo, useState } from "react"
import { Activity, BadgeCheck, CalendarClock, ShieldAlert, ShieldCheck, Trophy } from "lucide-react"

import { BettingTable } from "@/components/BettingTable"
import { CurrencyInput } from "@/components/CurrencyInput"
import { SummaryCards } from "@/components/SummaryCards"
import { Toolbar } from "@/components/Toolbar"
import { Badge } from "@/components/ui/badge"
import { TooltipProvider } from "@/components/ui/tooltip"
import { exampleGames, exampleInitialInput } from "@/data/exampleGames"
import {
  calculateCascade,
  exportCSV,
  normalizeGameStatus,
  parseCurrency,
  sortGamesByDateTime,
} from "@/lib/betting"
import type { Game, GameDraft } from "@/types/betting"

const storageKey = "aposta-acumulada-cascata:v1"

type StoredState = {
  initialInput: string
  games: Game[]
}

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
}

function createGame(game?: Partial<Game | GameDraft>): Game {
  const id = game && "id" in game && typeof game.id === "string" ? game.id : createId()

  return {
    id,
    data: game?.data ?? "",
    horario: game?.horario ?? "",
    jogo: game?.jogo ?? "",
    vencedor: game?.vencedor ?? "",
    odd: game?.odd ?? "",
    placar: game?.placar ?? "",
    status: normalizeGameStatus(game?.status),
  }
}

function readStoredState(): StoredState {
  try {
    const stored = localStorage.getItem(storageKey)

    if (!stored) {
      return { initialInput: "", games: [] }
    }

    const parsed = JSON.parse(stored) as Partial<StoredState>

    return {
      initialInput: typeof parsed.initialInput === "string" ? parsed.initialInput : "",
      games: Array.isArray(parsed.games) ? parsed.games.map((game) => createGame(game)) : [],
    }
  } catch {
    return { initialInput: "", games: [] }
  }
}

function App() {
  const [storedState] = useState(readStoredState)
  const [initialInput, setInitialInput] = useState(storedState.initialInput)
  const [games, setGames] = useState<Game[]>(storedState.games)

  const summary = useMemo(
    () => calculateCascade(parseCurrency(initialInput), games),
    [initialInput, games]
  )

  const statusMeta = {
    empty: {
      label: "Sem jogos",
      icon: Trophy,
      className: "border-zinc-200 bg-white/70 text-zinc-700",
    },
    open: {
      label: "Em andamento",
      icon: Activity,
      className: "border-amber-200 bg-amber-50/90 text-amber-700",
    },
    lost: {
      label: "Bilhete perdido",
      icon: ShieldAlert,
      className: "border-red-200 bg-red-50/90 text-red-700",
    },
    won: {
      label: "Bilhete verde",
      icon: ShieldCheck,
      className: "border-emerald-200 bg-emerald-50/90 text-emerald-700",
    },
  }[summary.ticketStatus]
  const StatusIcon = statusMeta.icon

  useEffect(() => {
    if (!initialInput.trim() && games.length === 0) {
      localStorage.removeItem(storageKey)
      return
    }

    localStorage.setItem(storageKey, JSON.stringify({ initialInput, games }))
  }, [initialInput, games])

  function handleAddGame() {
    setGames((currentGames) => [...currentGames, createGame()])
  }

  function handleSort() {
    setGames((currentGames) => sortGamesByDateTime(currentGames))
  }

  function handleRecalculate() {
    setGames((currentGames) => sortGamesByDateTime([...currentGames]))
  }

  function handleFillExample() {
    setInitialInput(exampleInitialInput)
    setGames(sortGamesByDateTime(exampleGames.map((game) => createGame(game))))
  }

  function handleClearAll() {
    localStorage.removeItem(storageKey)
    setInitialInput("")
    setGames([])
  }

  function handleUpdateGame<Field extends keyof Omit<Game, "id">>(
    id: string,
    field: Field,
    value: Game[Field]
  ) {
    setGames((currentGames) =>
      currentGames.map((game) => (game.id === id ? { ...game, [field]: value } : game))
    )
  }

  function handleRemoveGame(id: string) {
    setGames((currentGames) => currentGames.filter((game) => game.id !== id))
  }

  return (
    <TooltipProvider>
      <main className="min-h-screen bg-background text-foreground">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pb-24 pt-3 sm:px-5 sm:pt-5 lg:gap-5 lg:pb-10">
          <header className="overflow-hidden rounded-lg border border-white/70 bg-white/75 shadow-sm shadow-zinc-200/80 backdrop-blur-xl">
            <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_340px] lg:items-end">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="h-6 rounded-lg border border-zinc-200 bg-zinc-950 text-white">
                    <BadgeCheck className="size-3.5" />
                    Copa
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`h-6 rounded-lg px-2.5 ${statusMeta.className}`}
                  >
                    <StatusIcon className="size-3.5" />
                    {statusMeta.label}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-zinc-500">Acumulada</p>
                  <h1 className="max-w-2xl text-4xl font-semibold tracking-normal text-zinc-950 sm:text-5xl">
                    Central da Copa
                  </h1>
                </div>

                <div className="grid max-w-xl grid-cols-3 gap-2 text-center sm:max-w-md">
                  <div className="rounded-lg bg-zinc-100/80 px-2 py-2">
                    <div className="font-mono text-lg font-semibold text-zinc-950">
                      {summary.wonCount}
                    </div>
                    <div className="text-xs font-medium text-zinc-500">certos</div>
                  </div>
                  <div className="rounded-lg bg-zinc-100/80 px-2 py-2">
                    <div className="font-mono text-lg font-semibold text-zinc-950">
                      {summary.lostCount}
                    </div>
                    <div className="text-xs font-medium text-zinc-500">erros</div>
                  </div>
                  <div className="rounded-lg bg-zinc-100/80 px-2 py-2">
                    <div className="font-mono text-lg font-semibold text-zinc-950">
                      {summary.pendingCount}
                    </div>
                    <div className="text-xs font-medium text-zinc-500">pendentes</div>
                  </div>
                </div>
              </div>

              <CurrencyInput value={initialInput} onChange={setInitialInput} variant="glass" />
            </div>
          </header>

          <SummaryCards summary={summary} />

          <section className="rounded-lg border border-white/70 bg-white/75 shadow-sm shadow-zinc-200/80 backdrop-blur-xl">
            <div className="grid gap-3 border-b border-zinc-200/80 p-3 sm:p-4 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                  <CalendarClock className="size-4 text-blue-600" />
                  Jogos
                </div>
                <div className="mt-1 text-sm text-zinc-500">{summary.gameCount} na lista</div>
              </div>
              <Toolbar
                onAddGame={handleAddGame}
                onSort={handleSort}
                onRecalculate={handleRecalculate}
                onFillExample={handleFillExample}
                onClearAll={handleClearAll}
                onExportCSV={() => exportCSV(summary.rows)}
                canExport={summary.rows.length > 0}
              />
            </div>

            <BettingTable
              rows={summary.rows}
              onUpdateGame={handleUpdateGame}
              onRemoveGame={handleRemoveGame}
            />
          </section>
        </div>
      </main>
    </TooltipProvider>
  )
}

export default App
