import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SetlistsPageClient } from "@/components/setlists/setlists-page-client"

export default async function SetlistsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle()

  if (!profile) {
    redirect("/dashboard")
  }

  // Get all setlists (upcoming and past) with leader and creator info
  const { data: setlists, error: setlistsError } = await supabase
    .from("setlists")
    .select(`
      *,
      leader:profiles!setlists_leader_id_fkey(first_name, last_name),
      creator:profiles!setlists_created_by_fkey(user_id, first_name, last_name)
    `)
    .order("date", { ascending: true })

  if (setlistsError) {
    console.log("[v0] Error loading setlists:", setlistsError.message)
  }

  return (
    <>
      <SetlistsPageClient setlists={setlists || []} profile={profile} />
    </>
  )
}
