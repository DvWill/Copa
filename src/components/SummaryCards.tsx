import { BadgeCheck, Coins, Goal, ListChecks, Percent, TrendingUp } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { formatCurrencyBRL, formatOdd, formatPercent } from "@/lib/betting"
import { cn } from "@/lib/utils"
import type { CascadeSummary } from "@/types/betting"

type SummaryCardsProps = {
  summary: CascadeSummary
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const items = [
    {
      label: "Entrada",
      value: formatCurrencyBRL(summary.initialValue),
      supporting: "Banca inicial",
      icon: Coins,
      tone: "bg-blue-50 text-blue-600",
    },
    {
      label: "Jogos",
      value: summary.gameCount.toString(),
      supporting: `${summary.pendingCount} pendentes`,
      icon: ListChecks,
      tone: "bg-zinc-100 text-zinc-700",
    },
    {
      label: "Odd total",
      value: formatOdd(summary.oddTotal),
      supporting: "Multiplicador",
      icon: Percent,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Potencial",
      value: formatCurrencyBRL(summary.potentialReturn),
      supporting: `Lucro ${formatCurrencyBRL(summary.potentialProfit)}`,
      icon: Goal,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Atual",
      value: formatCurrencyBRL(summary.currentReturn),
      supporting: `Saldo ${formatCurrencyBRL(summary.currentProfit)}`,
      icon: TrendingUp,
      tone: summary.currentProfit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600",
      valueClassName: summary.currentProfit >= 0 ? "text-zinc-950" : "text-red-600",
      className: "col-span-2 sm:col-span-1",
    },
    {
      label: "Aproveitamento",
      value: formatPercent(summary.accuracyRate),
      supporting: `${summary.wonCount} certo / ${summary.lostCount} erro`,
      icon: BadgeCheck,
      tone: "bg-indigo-50 text-indigo-600",
    },
  ]

  return (
    <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:gap-3">
      {items.map((item) => {
        const Icon = item.icon

        return (
          <Card
            key={item.label}
            className={cn(
              "rounded-lg border-white/70 bg-white/75 py-0 shadow-sm shadow-zinc-200/80 backdrop-blur-xl",
              item.className
            )}
          >
            <CardContent className="p-3 sm:p-4">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="text-xs font-semibold uppercase tracking-normal text-zinc-500">
                  {item.label}
                </div>
                <span className={cn("flex size-8 items-center justify-center rounded-lg", item.tone)}>
                  <Icon className="size-4" />
                </span>
              </div>
              <div
                className={cn(
                  "break-words font-mono text-xl font-semibold leading-snug tracking-normal text-zinc-950 sm:text-2xl",
                  item.valueClassName
                )}
              >
                {item.value}
              </div>
              <div className="mt-1 truncate text-xs font-medium text-zinc-500">
                {item.supporting}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </section>
  )
}
