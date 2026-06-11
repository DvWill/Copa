import { useEffect, useMemo, useRef, useState } from "react"
import {
  Activity,
  BadgeCheck,
  CalendarClock,
  Cloud,
  CloudOff,
  LoaderCircle,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from "lucide-react"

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
import { loadRemoteState, saveRemoteState } from "@/lib/remoteState"
import type { BettingState, Game, GameDraft } from "@/types/betting"

type SyncStatus = "loading" | "saving" | "saved" | "error"

const legacyStorageKey = "aposta-acumulada-cascata:v1"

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

function readLegacyState(): BettingState | null {
  try {
    const stored = localStorage.getItem(legacyStorageKey)

    if (!stored) {
      return null
    }

    const parsed = JSON.parse(stored) as Partial<BettingState>
    const state = {
      initialInput: typeof parsed.initialInput === "string" ? parsed.initialInput : "",
      games: Array.isArray(parsed.games) ? parsed.games.map((game) => createGame(game)) : [],
    }

    return state.initialInput.trim() || state.games.length ? state : null
  } catch {
    return null
  }
}

function mergeLegacyState(remoteState: BettingState, legacyState: BettingState | null) {
  if (!legacyState) {
    return { state: remoteState, migrated: false }
  }

  const gamesById = new Map(remoteState.games.map((game) => [game.id, game]))
  let migrated = false

  for (const legacyGame of legacyState.games) {
    if (!gamesById.has(legacyGame.id)) {
      gamesById.set(legacyGame.id, legacyGame)
      migrated = true
    }
  }

  const initialInput = remoteState.initialInput.trim()
    ? remoteState.initialInput
    : legacyState.initialInput
  migrated ||= initialInput !== remoteState.initialInput

  return {
    state: {
      initialInput,
      games: Array.from(gamesById.values()),
    },
    migrated,
  }
}

function App() {
  const [initialInput, setInitialInput] = useState("")
  const [games, setGames] = useState<Game[]>([])
  const [hasLoadedRemote, setHasLoadedRemote] = useState(false)
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState("")
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("loading")
  const [syncMessage, setSyncMessage] = useState("Carregando Neon")
  const latestSnapshotRef = useRef("")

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
    let isMounted = true

    async function hydrateState() {
      try {
        const remoteState = await loadRemoteState()
        const normalizedRemoteState: BettingState = {
          initialInput: remoteState.initialInput,
          games: remoteState.games.map((game) => createGame(game)),
        }
        const legacyState = readLegacyState()
        const mergedState = mergeLegacyState(normalizedRemoteState, legacyState)
        let normalizedState = mergedState.state
        let snapshot = JSON.stringify(normalizedState)
        let nextSyncStatus: SyncStatus = "saved"
        let nextSyncMessage = "Salvo no Neon"

        if (mergedState.migrated) {
          try {
            const savedState = await saveRemoteState(mergedState.state)
            normalizedState = {
              initialInput: savedState.initialInput,
              games: savedState.games.map((game) => createGame(game)),
            }
            snapshot = JSON.stringify(normalizedState)
            nextSyncMessage = "Migrado para Neon"
            localStorage.removeItem(legacyStorageKey)
          } catch {
            snapshot = JSON.stringify(normalizedRemoteState)
            nextSyncStatus = "error"
            nextSyncMessage = "Falha ao migrar"
          }
        } else if (legacyState) {
          localStorage.removeItem(legacyStorageKey)
        }

        if (!isMounted) {
          return
        }

        setInitialInput(normalizedState.initialInput)
        setGames(normalizedState.games)
        setLastSavedSnapshot(snapshot)
        latestSnapshotRef.current = snapshot
        setSyncStatus(nextSyncStatus)
        setSyncMessage(nextSyncMessage)
        setHasLoadedRemote(true)
      } catch {
        if (!isMounted) {
          return
        }

        const snapshot = JSON.stringify({ initialInput: "", games: [] })

        setLastSavedSnapshot(snapshot)
        latestSnapshotRef.current = snapshot
        setSyncStatus("error")
        setSyncMessage("Configure DATABASE_URL na Vercel")
        setHasLoadedRemote(true)
      }
    }

    void hydrateState()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (!hasLoadedRemote) {
      return
    }

    const state: BettingState = { initialInput, games }
    const snapshot = JSON.stringify(state)
    latestSnapshotRef.current = snapshot

    if (snapshot === lastSavedSnapshot) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      setSyncStatus("saving")
      setSyncMessage("Salvando no Neon")

      saveRemoteState(state)
        .then((savedState) => {
          if (latestSnapshotRef.current !== snapshot) {
            return
          }

          setLastSavedSnapshot(JSON.stringify(savedState))
          setSyncStatus("saved")
          setSyncMessage("Salvo no Neon")
        })
        .catch(() => {
          if (latestSnapshotRef.current !== snapshot) {
            return
          }

          setSyncStatus("error")
          setSyncMessage("Falha ao salvar")
        })
    }, 600)

    return () => window.clearTimeout(timeoutId)
  }, [games, hasLoadedRemote, initialInput, lastSavedSnapshot])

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

  const syncMeta = {
    loading: {
      icon: LoaderCircle,
      className: "border-blue-200 bg-blue-50 text-blue-700",
      iconClassName: "animate-spin",
    },
    saving: {
      icon: LoaderCircle,
      className: "border-blue-200 bg-blue-50 text-blue-700",
      iconClassName: "animate-spin",
    },
    saved: {
      icon: Cloud,
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      iconClassName: "",
    },
    error: {
      icon: CloudOff,
      className: "border-red-200 bg-red-50 text-red-700",
      iconClassName: "",
    },
  }[syncStatus]
  const SyncIcon = syncMeta.icon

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
                  <Badge
                    variant="outline"
                    className={`h-6 rounded-lg px-2.5 ${syncMeta.className}`}
                  >
                    <SyncIcon className={`size-3.5 ${syncMeta.iconClassName}`} />
                    {syncMessage}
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
