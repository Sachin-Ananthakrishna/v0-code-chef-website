import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { ensureTeamCanAccessRound2 } from "@/lib/coding/round2"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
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
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .single()

    if (error || !data) {
      return NextResponse.json(
        { error: "Problem not found" },
        { status: 404 }
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching problem:", error)
    return NextResponse.json(
      { error: "Failed to fetch problem" },
      { status: 500 }
    )
  }
}
