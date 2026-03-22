import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { verifyAdminRequest } from "@/lib/admin/session"

export const runtime = "nodejs"

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const url = new URL(req.url)
  const teamId = url.searchParams.get("teamId")

  if (!teamId || !UUID_REGEX.test(teamId)) {
    return NextResponse.json({ error: "Valid teamId is required" }, { status: 400 })
  }

  const supabase = createAdminClient()

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .select("id, team_name, college_name")
    .eq("id", teamId)
    .single()

  if (teamError || !team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 })
  }

  const { data, error } = await supabase
    .from("answers")
    .select("id, question_id, selected_option, is_correct, created_at")
    .eq("team_id", teamId)
    .order("question_id", { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    team,
    submissions: Array.isArray(data) ? data : [],
  })
}
