"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus } from "lucide-react"
import Link from "next/link"
import { SetlistsTable } from "./setlists-table"
import { useState, useMemo } from "react"
import { ArrowLeft } from "lucide-react"

interface SetlistsPageClientProps {
  setlists: any[]
  profile: {
    role: string
  }
}

function parseLocalDate(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number)
  return new Date(year, month - 1, day)
}

function getCreatorId(setlist: any): string | null {
  return setlist.creator?.user_id || setlist.created_by || null
}

export function SetlistsPageClient({ setlists, profile }: SetlistsPageClientProps) {
  const canCreate = profile.role === "Admin" || profile.role === "Editor y Creador"

  const [filter, setFilter] = useState<"upcoming" | "past" | "all">("upcoming")
  const [creatorFilter, setCreatorFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  // Usuarios que han creado setlists
  const creators = useMemo(() => {
    const byId = new Map<string, string>()
    for (const setlist of setlists) {
      const id = getCreatorId(setlist)
      if (!id) continue
      const name = setlist.creator
        ? `${setlist.creator.first_name} ${setlist.creator.last_name}`.trim()
        : "Usuario"
      byId.set(id, name)
    }
    return Array.from(byId, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "es"))
  }, [setlists])

  const hasUnassigned = useMemo(() => setlists.some((s) => !getCreatorId(s)), [setlists])

  // Filtrar y ordenar setlists según las opciones seleccionadas
  const filteredSetlists = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    let filtered: any[]
    if (filter === "upcoming") {
      filtered = setlists.filter((s) => parseLocalDate(s.date) >= today)
    } else if (filter === "past") {
      filtered = setlists.filter((s) => parseLocalDate(s.date) < today)
    } else {
      filtered = [...setlists]
    }

    if (creatorFilter === "none") {
      filtered = filtered.filter((s) => !getCreatorId(s))
    } else if (creatorFilter !== "all") {
      filtered = filtered.filter((s) => getCreatorId(s) === creatorFilter)
    }

    filtered.sort((a, b) => {
      const dateA = parseLocalDate(a.date).getTime()
      const dateB = parseLocalDate(b.date).getTime()

      if (filter === "past") {
        // Para pasadas, mostrar las más recientes primero
        return dateB - dateA
      } else {
        // Para próximas y todas, mostrar las más cercanas primero
        return dateA - dateB
      }
    })

    return filtered
  }, [setlists, filter, creatorFilter])

  // Calcular paginación
  const totalPages = Math.ceil(filteredSetlists.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedSetlists = filteredSetlists.slice(startIndex, startIndex + itemsPerPage)

  // Resetear página al cambiar filtro
  const handleFilterChange = (value: "upcoming" | "past" | "all") => {
    setFilter(value)
    setCurrentPage(1)
  }

  const handleCreatorChange = (value: string) => {
    setCreatorFilter(value)
    setCurrentPage(1)
  }

  return (
    <div className="min-h-svh bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto px-6 py-8">
        <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/dashboard">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
          <div>
            <h1 className="text-3xl font-bold">Setlists</h1>
            <p className="text-muted-foreground">Listas de canciones por reunión</p>
          </div>
          {canCreate && (
            <Button asChild>
              <Link href="/dashboard/setlists/create">
                <Plus className="mr-2 h-4 w-4" />
                Nueva Lista
              </Link>
            </Button>
          )}
        </div>

        <div className="mb-6 flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <Label htmlFor="dateFilter">Reuniones</Label>
            <Select value={filter} onValueChange={handleFilterChange}>
              <SelectTrigger id="dateFilter" className="w-[250px]">
                <SelectValue placeholder="Filtrar reuniones" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Reuniones Siguientes</SelectItem>
                <SelectItem value="past">Reuniones Pasadas</SelectItem>
                <SelectItem value="all">Todas las Reuniones</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="creatorFilter">Creado por</Label>
            <Select value={creatorFilter} onValueChange={handleCreatorChange}>
              <SelectTrigger id="creatorFilter" className="w-[250px]">
                <SelectValue placeholder="Filtrar por creador" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los usuarios</SelectItem>
                {creators.map((creator) => (
                  <SelectItem key={creator.id} value={creator.id}>
                    {creator.name}
                  </SelectItem>
                ))}
                {hasUnassigned && <SelectItem value="none">Sin creador</SelectItem>}
              </SelectContent>
            </Select>
          </div>
        </div>

        <SetlistsTable setlists={paginatedSetlists} canEdit={canCreate} />

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
              Página {currentPage} de {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Siguiente
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
