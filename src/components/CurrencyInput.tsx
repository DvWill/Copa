import { Coins } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatCurrencyBRL, parseCurrency } from "@/lib/betting"
import { cn } from "@/lib/utils"

type CurrencyInputProps = {
  value: string
  onChange: (value: string) => void
  variant?: "default" | "glass"
}

function formatCurrencyInput(value: number): string {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function CurrencyInput({ value, onChange, variant = "default" }: CurrencyInputProps) {
  const parsedValue = parseCurrency(value)
  const isGlass = variant === "glass"

  return (
    <div
      className={cn(
        "grid gap-2 rounded-lg",
        isGlass && "border border-zinc-200 bg-zinc-50/80 p-3 shadow-inner shadow-white/70"
      )}
    >
      <Label
        htmlFor="initial-input"
        className={cn("text-sm font-medium text-muted-foreground", isGlass && "text-zinc-500")}
      >
        Entrada inicial
      </Label>
      <div className="relative">
        <Coins
          className={cn(
            "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary",
            isGlass && "text-blue-600"
          )}
        />
        <Input
          id="initial-input"
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => onChange(value.trim() ? formatCurrencyInput(parsedValue) : "")}
          placeholder="18,20"
          className={cn(
            "h-12 rounded-lg pl-10 text-base font-semibold",
            isGlass &&
              "border-zinc-200 bg-white text-zinc-950 placeholder:text-zinc-400 focus-visible:border-blue-500 focus-visible:ring-blue-500/20"
          )}
        />
      </div>
      <div className={cn("font-mono text-sm text-muted-foreground", isGlass && "text-zinc-500")}>
        {formatCurrencyBRL(parsedValue)}
      </div>
    </div>
  )
}
