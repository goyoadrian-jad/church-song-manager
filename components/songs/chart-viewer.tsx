"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ExternalLink, FileText, Minus, Plus, RotateCcw } from "lucide-react"
import { isPdfChart } from "@/lib/songs/chart-file"

interface ChartViewerProps {
  url: string
  fileName: string
  mimeType: string
}

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]

export function ChartViewer({ url, fileName, mimeType }: ChartViewerProps) {
  const [zoomIndex, setZoomIndex] = useState(2)
  const isPdf = isPdfChart(mimeType)
  const zoom = ZOOM_STEPS[zoomIndex]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex min-w-0 items-center gap-2">
          <FileText className="h-5 w-5 shrink-0" />
          <span className="truncate" title={fileName}>
            Chart adjunto
          </span>
        </CardTitle>
        <Button variant="outline" size="sm" asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
            Abrir
          </a>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isPdf && (
          <div className="flex flex-wrap items-center gap-4 rounded-lg bg-muted/30 p-4">
            <span className="text-sm font-medium">Zoom:</span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
                disabled={zoomIndex === 0}
                aria-label="Reducir zoom"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-14 text-center font-mono text-sm font-bold">{Math.round(zoom * 100)}%</span>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
                disabled={zoomIndex === ZOOM_STEPS.length - 1}
                aria-label="Aumentar zoom"
              >
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="ml-1"
                onClick={() => setZoomIndex(2)}
                disabled={zoomIndex === 2}
              >
                <RotateCcw className="h-4 w-4" />
                Ajustar
              </Button>
            </div>
          </div>
        )}

        {isPdf ? (
          <iframe
            src={url}
            title={`Chart de ${fileName}`}
            className="h-[75vh] w-full rounded-lg border bg-muted/30"
          />
        ) : (
          <div className="max-h-[75vh] overflow-auto rounded-lg border bg-muted/30 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`Chart de la canción ${fileName}`}
              className="mx-auto block h-auto max-w-none rounded-sm bg-white shadow-sm"
              style={{ width: `${zoom * 100}%` }}
            />
          </div>
        )}

        <p className="break-all text-sm text-muted-foreground">{fileName}</p>
      </CardContent>
    </Card>
  )
}
