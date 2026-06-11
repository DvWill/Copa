import { CheckCircle2, Clock3, Trash2, XCircle, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatCurrencyBRL } from "@/lib/betting"
import { cn } from "@/lib/utils"
import type { CascadeRow, Game, GameStatus } from "@/types/betting"

type EditableGameField = keyof Omit<Game, "id">

type BettingTableProps = {
  rows: CascadeRow[]
  onUpdateGame: <Field extends EditableGameField>(
    id: string,
    field: Field,
    value: Game[Field]
  ) => void
  onRemoveGame: (id: string) => void
}

type StatusOption = {
  value: GameStatus
  label: string
  shortLabel: string
  icon: LucideIcon
  activeClass: string
}

const inputBaseClass = "h-10 min-w-0 rounded-lg border-zinc-200 bg-white text-zinc-950"
const mobileInputClass = "h-11 rounded-lg border-zinc-200 bg-white text-base text-zinc-950"

const statusOptions: StatusOption[] = [
  {
    value: "pending",
    label: "Pendente",
    shortLabel: "Pend.",
    icon: Clock3,
    activeClass: "bg-amber-100 text-amber-700 hover:bg-amber-100",
  },
  {
    value: "won",
    label: "Certo",
    shortLabel: "Certo",
    icon: CheckCircle2,
    activeClass: "bg-emerald-600 text-white hover:bg-emerald-600",
  },
  {
    value: "lost",
    label: "Erro",
    shortLabel: "Erro",
    icon: XCircle,
    activeClass: "bg-red-600 text-white hover:bg-red-600",
  },
]

const rowAccentClass: Record<GameStatus, string> = {
  pending: "border-l-amber-400",
  won: "border-l-emerald-500",
  lost: "border-l-red-500",
}

const cardStatusClass: Record<GameStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  won: "border-emerald-200 bg-emerald-50 text-emerald-700",
  lost: "border-red-200 bg-red-50 text-red-700",
}

function getStatusLabel(status: GameStatus): string {
  return statusOptions.find((option) => option.value === status)?.label ?? "Pendente"
}

function FieldLabel({ children }: { children: string }) {
  return <span className="text-xs font-semibold uppercase tracking-normal text-zinc-500">{children}</span>
}

export function BettingTable({ rows, onUpdateGame, onRemoveGame }: BettingTableProps) {
  if (rows.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-zinc-500">
        Nenhum jogo cadastrado.
      </div>
    )
  }

  return (
    <div className="bg-transparent">
      <div className="grid gap-3 p-3 lg:hidden">
        {rows.map((row) => (
          <article
            key={row.id}
            className={cn(
              "rounded-lg border border-white/70 bg-white/80 p-3 shadow-sm shadow-zinc-200/80 backdrop-blur-xl",
              rowAccentClass[row.status]
            )}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-zinc-950 font-mono text-xs font-semibold text-white">
                    {row.position}
                  </span>
                  <span
                    className={cn(
                      "inline-flex h-7 items-center rounded-lg border px-2 text-xs font-semibold",
                      cardStatusClass[row.status]
                    )}
                  >
                    {getStatusLabel(row.status)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <Input
                    value={row.jogo.split(" x ")[0] ?? row.jogo}
                    onChange={(event) => {
                      const [, away = ""] = row.jogo.split(" x ")
                      onUpdateGame(row.id, "jogo", `${event.target.value} x ${away}`.trim())
                    }}
                    placeholder="Mandante"
                    className={cn(mobileInputClass, "text-center font-semibold")}
                  />
                  <span className="text-xs font-semibold text-zinc-400">x</span>
                  <Input
                    value={row.jogo.split(" x ")[1] ?? ""}
                    onChange={(event) => {
                      const [home = ""] = row.jogo.split(" x ")
                      onUpdateGame(row.id, "jogo", `${home} x ${event.target.value}`.trim())
                    }}
                    placeholder="Visitante"
                    className={cn(mobileInputClass, "text-center font-semibold")}
                  />
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onRemoveGame(row.id)}
                aria-label={`Remover jogo ${row.position}`}
                className="size-9 text-red-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1.5">
                <FieldLabel>Data</FieldLabel>
                <Input
                  value={row.data}
                  onChange={(event) => onUpdateGame(row.id, "data", event.target.value)}
                  placeholder="11/06"
                  className={mobileInputClass}
                />
              </label>
              <label className="grid gap-1.5">
                <FieldLabel>Hora</FieldLabel>
                <Input
                  value={row.horario}
                  onChange={(event) => onUpdateGame(row.id, "horario", event.target.value)}
                  placeholder="16h"
                  className={mobileInputClass}
                />
              </label>
              <label className="grid gap-1.5">
                <FieldLabel>Palpite</FieldLabel>
                <Input
                  value={row.vencedor}
                  onChange={(event) => onUpdateGame(row.id, "vencedor", event.target.value)}
                  placeholder="Vencedor"
                  className={mobileInputClass}
                />
              </label>
              <label className="grid gap-1.5">
                <FieldLabel>Odd</FieldLabel>
                <Input
                  value={row.odd}
                  onChange={(event) => onUpdateGame(row.id, "odd", event.target.value)}
                  inputMode="decimal"
                  placeholder="1,43"
                  aria-invalid={row.isOddInvalid}
                  className={cn(
                    mobileInputClass,
                    "font-mono",
                    row.isOddInvalid && "border-destructive ring-2 ring-destructive/20"
                  )}
                />
              </label>
            </div>

            <div className="mt-3 grid gap-2">
              <label className="grid gap-1.5">
                <FieldLabel>Placar</FieldLabel>
                <Input
                  value={row.placar}
                  onChange={(event) => onUpdateGame(row.id, "placar", event.target.value)}
                  placeholder="2 x 1"
                  className={cn(mobileInputClass, "font-mono")}
                />
              </label>

              <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1">
                {statusOptions.map((option) => {
                  const Icon = option.icon
                  const isActive = row.status === option.value

                  return (
                    <Button
                      key={option.value}
                      type="button"
                      variant="ghost"
                      size="lg"
                      aria-pressed={isActive}
                      aria-label={`${option.label} no jogo ${row.position}`}
                      onClick={() => onUpdateGame(row.id, "status", option.value)}
                      className={cn("h-10 rounded-lg text-xs", isActive && option.activeClass)}
                    >
                      <Icon className="size-4" />
                      {option.shortLabel}
                    </Button>
                  )
                })}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-200/80 pt-3">
              <div>
                <div className="text-xs font-medium text-zinc-500">Potencial</div>
                <div className="font-mono text-sm font-semibold text-zinc-950">
                  {formatCurrencyBRL(row.accumulated)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-zinc-500">Atual</div>
                <div
                  className={cn(
                    "font-mono text-sm font-semibold text-zinc-950",
                    row.currentReturn === 0 && row.status === "lost" && "text-red-600",
                    row.currentReturn > 0 && row.status === "won" && "text-emerald-700"
                  )}
                >
                  {formatCurrencyBRL(row.currentReturn)}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <Table className="min-w-[1180px]">
          <TableHeader>
            <TableRow className="bg-zinc-950 hover:bg-zinc-950">
              <TableHead className="w-[48px] text-center text-white/80">Nº</TableHead>
              <TableHead className="w-[80px] text-white/80">Data</TableHead>
              <TableHead className="w-[72px] text-white/80">Hora</TableHead>
              <TableHead className="w-[220px] text-white/80">Partida</TableHead>
              <TableHead className="w-[150px] text-white/80">Palpite</TableHead>
              <TableHead className="w-[70px] text-white/80">Odd</TableHead>
              <TableHead className="w-[82px] text-white/80">Placar</TableHead>
              <TableHead className="w-[185px] text-white/80">Resultado</TableHead>
              <TableHead className="w-[120px] text-right text-white/80">Potencial</TableHead>
              <TableHead className="w-[120px] text-right text-white/80">Atual</TableHead>
              <TableHead className="w-[53px] text-center text-white/80">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(
                  "border-l-4 bg-white/70 transition-colors hover:bg-zinc-50",
                  rowAccentClass[row.status]
                )}
              >
                <TableCell className="text-center font-mono text-sm font-semibold">
                  {row.position}
                </TableCell>
                <TableCell>
                  <Input
                    value={row.data}
                    onChange={(event) => onUpdateGame(row.id, "data", event.target.value)}
                    placeholder="11/06"
                    className={inputBaseClass}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.horario}
                    onChange={(event) => onUpdateGame(row.id, "horario", event.target.value)}
                    placeholder="16h"
                    className={inputBaseClass}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.jogo}
                    onChange={(event) => onUpdateGame(row.id, "jogo", event.target.value)}
                    placeholder="Time A x Time B"
                    className={inputBaseClass}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.vencedor}
                    onChange={(event) => onUpdateGame(row.id, "vencedor", event.target.value)}
                    placeholder="Vencedor"
                    className={inputBaseClass}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.odd}
                    onChange={(event) => onUpdateGame(row.id, "odd", event.target.value)}
                    inputMode="decimal"
                    placeholder="1,43"
                    aria-invalid={row.isOddInvalid}
                    className={cn(
                      inputBaseClass,
                      "font-mono",
                      row.isOddInvalid && "border-destructive ring-2 ring-destructive/20"
                    )}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.placar}
                    onChange={(event) => onUpdateGame(row.id, "placar", event.target.value)}
                    placeholder="2 x 1"
                    className={cn(inputBaseClass, "font-mono")}
                  />
                </TableCell>
                <TableCell>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1">
                    {statusOptions.map((option) => {
                      const Icon = option.icon
                      const isActive = row.status === option.value

                      return (
                        <Button
                          key={option.value}
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-pressed={isActive}
                          aria-label={`${option.label} no jogo ${row.position}`}
                          onClick={() => onUpdateGame(row.id, "status", option.value)}
                          className={cn("h-8 gap-1 rounded-lg px-2 text-xs", isActive && option.activeClass)}
                        >
                          <Icon className="size-3.5" />
                          {option.shortLabel}
                        </Button>
                      )
                    })}
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono text-sm font-semibold">
                  {formatCurrencyBRL(row.accumulated)}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right font-mono text-sm font-semibold",
                    row.currentReturn === 0 && row.status === "lost" && "text-red-600",
                    row.currentReturn > 0 && row.status === "won" && "text-emerald-700"
                  )}
                >
                  {formatCurrencyBRL(row.currentReturn)}
                </TableCell>
                <TableCell className="text-center">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onRemoveGame(row.id)}
                        aria-label={`Remover jogo ${row.position}`}
                      >
                        <Trash2 className="text-red-500" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Remover</TooltipContent>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
