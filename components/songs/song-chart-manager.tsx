"use client"

import { useRef, useState, type DragEvent } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { FileText, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react"
import {
  CHART_BUCKET,
  CHART_MAX_BYTES,
  chartExtensionForType,
  formatFileSize,
  isAllowedChartType,
  isPdfChart,
} from "@/lib/songs/chart-file"
import { cn } from "@/lib/utils"

export interface AttachedChart {
  path: string
  name: string
  type: string
  size: number | null
}

interface SongChartManagerProps {
  songId: string
  initialChart: AttachedChart | null
}

export function SongChartManager({ songId, initialChart }: SongChartManagerProps) {
  const router = useRouter()
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [chart, setChart] = useState<AttachedChart | null>(initialChart)
  const [isUploading, setIsUploading] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = async (file: File) => {
    if (!isAllowedChartType(file.type)) {
      toast({
        title: "Formato no permitido",
        description: "Adjunta una imagen (PNG, JPG o WebP) o un PDF.",
        variant: "destructive",
      })
      return
    }
    if (file.size > CHART_MAX_BYTES) {
      toast({
        title: "Archivo demasiado grande",
        description: "El tamaño máximo es 10 MB.",
        variant: "destructive",
      })
      return
    }

    setIsUploading(true)
    const supabase = createClient()
    const path = `${songId}/${crypto.randomUUID()}.${chartExtensionForType(file.type)}`

    try {
      const { error: uploadError } = await supabase.storage
        .from(CHART_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) throw uploadError

      const { error: updateError } = await supabase
        .from("songs")
        .update({
          chart_file_path: path,
          chart_file_name: file.name,
          chart_file_type: file.type,
          chart_file_size: file.size,
          updated_at: new Date().toISOString(),
        })
        .eq("id", songId)

      if (updateError) {
        await supabase.storage.from(CHART_BUCKET).remove([path])
        throw updateError
      }

      const previousPath = chart?.path
      if (previousPath && previousPath !== path) {
        await supabase.storage.from(CHART_BUCKET).remove([previousPath])
      }

      setChart({ path, name: file.name, type: file.type, size: file.size })
      toast({
        title: previousPath ? "Chart actualizado" : "Chart adjuntado",
        description: file.name,
      })
      router.refresh()
    } catch (error) {
      console.error("[v0] Error al adjuntar el chart:", error)
      toast({
        title: "No se pudo adjuntar el chart",
        description: error instanceof Error ? error.message : "Inténtalo de nuevo.",
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const handleRemove = async () => {
    if (!chart) return
    setIsRemoving(true)
    const supabase = createClient()

    try {
      const { error: updateError } = await supabase
        .from("songs")
        .update({
          chart_file_path: null,
          chart_file_name: null,
          chart_file_type: null,
          chart_file_size: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", songId)
      if (updateError) throw updateError

      const { error: removeError } = await supabase.storage.from(CHART_BUCKET).remove([chart.path])
      if (removeError) {
        console.error("[v0] No se pudo eliminar el archivo del almacenamiento:", removeError)
      }

      setChart(null)
      setConfirmRemove(false)
      toast({ title: "Chart eliminado", description: "La canción vuelve a mostrar solo los acordes de la app." })
      router.refresh()
    } catch (error) {
      console.error("[v0] Error al eliminar el chart:", error)
      toast({
        title: "No se pudo eliminar el chart",
        description: error instanceof Error ? error.message : "Inténtalo de nuevo.",
        variant: "destructive",
      })
    } finally {
      setIsRemoving(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (isUploading) return
    const file = event.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  const busy = isUploading || isRemoving

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Chart adjunto
        </CardTitle>
        <CardDescription>
          Adjunta el chart de la canción en imagen o PDF. Los músicos podrán alternar entre estos acordes y los cargados
          en la app.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />

        {chart ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
              {isPdfChart(chart.type) ? (
                <FileText className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ImageIcon className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium" title={chart.name}>
                {chart.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {isPdfChart(chart.type) ? "PDF" : "Imagen"}
                {chart.size ? ` · ${formatFileSize(chart.size)}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Reemplazar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmRemove(true)}
                disabled={busy}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Quitar
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center transition-colors",
              isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/20",
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              ) : (
                <Upload className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {isUploading ? "Subiendo chart..." : "Arrastra aquí tu chart o selecciona un archivo"}
              </p>
              <p className="text-xs text-muted-foreground">Imagen (PNG, JPG, WebP) o PDF · Máximo 10 MB</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
              Seleccionar archivo
            </Button>
          </div>
        )}

        <AlertDialog open={confirmRemove} onOpenChange={(open) => !open && setConfirmRemove(false)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Quitar el chart adjunto?</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminará el archivo &quot;{chart?.name}&quot;. La canción conservará sus acordes cargados en la app.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isRemoving}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={(event) => {
                  event.preventDefault()
                  void handleRemove()
                }}
                disabled={isRemoving}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isRemoving ? "Eliminando..." : "Quitar chart"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}
