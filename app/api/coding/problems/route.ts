import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { ensureTeamCanAccessRound2 } from "@/lib/coding/round2"

export async function GET() {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const access = await ensureTeamCanAccessRound2(supabase, user.id)
    if (!access.allowed) {
      return NextResponse.json({ error: access.reason ?? "Forbidden" }, { status: 403 })
    }

    const { data, error } = await supabase
      .from("coding_problems")
      .select("id, title, description, difficulty, max_score, created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("Error fetching problems:", error)
    return NextResponse.json(
      { error: "Failed to fetch problems" },
      { status: 500 }
    )
  }
}
