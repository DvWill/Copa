import { ArrowUpDown, Calculator, Download, Plus, Sparkles, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"

type ToolbarProps = {
  onAddGame: () => void
  onSort: () => void
  onRecalculate: () => void
  onFillExample: () => void
  onClearAll: () => void
  onExportCSV: () => void
  canExport: boolean
}

export function Toolbar({
  onAddGame,
  onSort,
  onRecalculate,
  onFillExample,
  onClearAll,
  onExportCSV,
  canExport,
}: ToolbarProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
      <Button
        type="button"
        onClick={onAddGame}
        className="col-span-2 h-10 bg-zinc-950 text-white hover:bg-zinc-800 sm:col-span-1"
      >
        <Plus />
        Adicionar jogo
      </Button>
      <Button type="button" variant="secondary" onClick={onFillExample} className="h-10">
        <Sparkles />
        Exemplo
      </Button>
      <Button type="button" variant="outline" onClick={onSort} className="h-10 bg-white">
        <ArrowUpDown />
        Ordenar
      </Button>
      <Button type="button" variant="outline" onClick={onRecalculate} className="h-10 bg-white">
        <Calculator />
        Recalcular
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onExportCSV}
        disabled={!canExport}
        className="h-10 bg-white"
      >
        <Download />
        CSV
      </Button>
      <Button type="button" variant="destructive" onClick={onClearAll} className="h-10">
        <Trash2 />
        Limpar
      </Button>
    </div>
  )
}
