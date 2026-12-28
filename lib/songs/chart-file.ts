export const CHART_BUCKET = "song-charts"
export const CHART_MAX_BYTES = 10 * 1024 * 1024

export const CHART_ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"] as const

export type ChartMimeType = (typeof CHART_ALLOWED_TYPES)[number]

export function isAllowedChartType(type: string): type is ChartMimeType {
  return (CHART_ALLOWED_TYPES as readonly string[]).includes(type)
}

export function isPdfChart(type: string | null | undefined): boolean {
  return type === "application/pdf"
}

const EXTENSION_BY_TYPE: Record<ChartMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
}

export function chartExtensionForType(type: ChartMimeType): string {
  return EXTENSION_BY_TYPE[type]
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return ""
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
