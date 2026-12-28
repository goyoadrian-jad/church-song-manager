import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Music } from "lucide-react"
import Link from "next/link"
import { SongForm } from "@/components/songs/song-form"
import { SongChartManager } from "@/components/songs/song-chart-manager"

export default async function EditSongPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("user_id", user.id).single()

  if (profile?.role !== "Admin") {
    redirect("/dashboard/songs")
  }

  // Get song to edit
  const { data: song } = await supabase.from("songs").select("*").eq("id", id).single()

  if (!song) {
    redirect("/dashboard/songs")
  }

  // Get song types for the form
  const { data: songTypes } = await supabase.from("song_types").select("*").order("name")

  // Get existing songs for duplicate validation
  const { data: existingSongs } = await supabase
    .from("songs")
    .select("id, name, artist, lyrics, song_type_id, youtube_link")

  return (
    <div className="min-h-svh bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto px-6 py-8 max-w-3xl">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/songs">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">Editar Canción</h1>
            <p className="text-muted-foreground">Actualiza los datos de la canción</p>
          </div>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/songs/${id}/chords`}>
              <Music className="h-4 w-4 mr-2" />
              Editar Acordes
            </Link>
          </Button>
        </div>

        <SongForm song={song} songTypes={songTypes || []} userId={user.id} existingSongs={existingSongs || []} />

        <div className="mt-6">
          <SongChartManager
            songId={song.id}
            initialChart={
              song.chart_file_path
                ? {
                    path: song.chart_file_path,
                    name: song.chart_file_name || "Chart adjunto",
                    type: song.chart_file_type || "",
                    size: song.chart_file_size || null,
                  }
                : null
            }
          />
        </div>
      </div>
    </div>
  )
}
