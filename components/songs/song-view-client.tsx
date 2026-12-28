"use client"

import { useState } from "react"
import { ChordViewer } from "@/components/songs/chord-viewer"
import { ChartViewer } from "@/components/songs/chart-viewer"
import { FileText, Music } from "lucide-react"
import { cn } from "@/lib/utils"

interface ChordPosition {
  id?: string
  chord: string
  lineIndex: number
  charPosition: number
}

export interface AttachedChartView {
  url: string
  name: string
  type: string
}

interface SongViewClientProps {
  lyrics: string
  originalKey: string
  chords: ChordPosition[]
  chart?: AttachedChartView | null
}

export function SongViewClient({ lyrics, originalKey, chords, chart }: SongViewClientProps) {
  const hasChords = chords.length > 0
  const hasChart = Boolean(chart?.url)
  const [view, setView] = useState<"app" | "chart">(hasChart && !hasChords ? "chart" : "app")

  const tabClass = (active: boolean) =>
    cn(
      "inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none",
      active
        ? "bg-background text-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground",
    )

  return (
    <div className="space-y-4">
      {hasChart && hasChords && chart && (
        <div
          role="tablist"
          aria-label="Forma de ver los acordes"
          className="flex w-full gap-1 rounded-lg border bg-muted p-1 sm:inline-flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "app"}
            onClick={() => setView("app")}
            className={tabClass(view === "app")}
          >
            <Music className="h-4 w-4" />
            Acordes en la app
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "chart"}
            onClick={() => setView("chart")}
            className={tabClass(view === "chart")}
          >
            <FileText className="h-4 w-4" />
            Chart adjunto
          </button>
        </div>
      )}

      {hasChart && chart && (view === "chart" || !hasChords) ? (
        <ChartViewer url={chart.url} fileName={chart.name} mimeType={chart.type} />
      ) : (
        <ChordViewer lyrics={lyrics} originalKey={originalKey} chords={chords} />
      )}
    </div>
  )
}
