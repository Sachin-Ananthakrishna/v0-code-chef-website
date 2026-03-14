import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { verifyAdminRequest } from "@/lib/admin/session"

export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabase = createAdminClient()
  const url = new URL(req.url)
  const teamId = url.searchParams.get("teamId")
  const problemId = url.searchParams.get("problemId")

  let query = supabase
    .from("coding_submissions")
    .select(
      `id, team_id, problem_id, programming_language, status, test_cases_passed, total_test_cases, execution_time_ms, memory_used_mb, score, submission_timestamp, source_code, teams(id, team_name, college_name), coding_problems(id, title)`
    )
    .order("submission_timestamp", { ascending: false })

  if (teamId) {
    query = query.eq("team_id", teamId)
  }
  if (problemId) {
    query = query.eq("problem_id", problemId)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data ?? [])
}
