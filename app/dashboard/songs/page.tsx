import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import SongsPageClient from "@/components/songs/songs-page-client"

export default async function SongsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  const { data: currentProfile } = await supabase.from("profiles").select("*").eq("user_id", user.id).single()

  // Get all songs with their song type
  const { data: songs } = await supabase
    .from("songs")
    .select(
      `
      *,
      song_types (
        id,
        name
      )
    `,
    )
    .order("created_at", { ascending: false })

  // Fetch creator profiles in one batch
  const creatorIds = [
    ...new Set(
      (songs || [])
        .map((song) => song.created_by)
        .filter((id): id is string => Boolean(id)),
    ),
  ]

  const creatorsById: Record<string, { first_name: string; last_name: string }> = {}
  if (creatorIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, first_name, last_name")
      .in("user_id", creatorIds)

    for (const profile of profiles || []) {
      creatorsById[profile.user_id] = {
        first_name: profile.first_name,
        last_name: profile.last_name,
      }
    }
  }

  const songsWithProfiles = (songs || []).map((song) => ({
    ...song,
    creator: song.created_by ? creatorsById[song.created_by] || null : null,
  }))

  const creators = Object.entries(creatorsById)
    .map(([id, profile]) => ({
      id,
      name: `${profile.first_name} ${profile.last_name}`.trim(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"))

  // Get all song types for filter
  const { data: songTypes } = await supabase.from("song_types").select("id, name").order("name")

  const canCreate = currentProfile?.role === "Admin" || currentProfile?.role === "Editor y Creador"
  const isAdmin = currentProfile?.role === "Admin"

  return (
    <div className="min-h-svh bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Repertorio de Canciones</h1>
            <p className="text-muted-foreground">Gestiona el repertorio musical completo</p>
          </div>
        </div>

        <SongsPageClient
          songs={songsWithProfiles || []}
          songTypes={songTypes || []}
          creators={creators}
          canCreate={canCreate}
          isAdmin={isAdmin}
          currentUserId={user.id}
        />
      </div>
    </div>
  )
}
