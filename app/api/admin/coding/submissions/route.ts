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

  const supabase = createAdminClient()
  const url = new URL(req.url)
  const teamId = url.searchParams.get("teamId")
  const problemId = url.searchParams.get("problemId")

  if (teamId && !UUID_REGEX.test(teamId)) {
    return NextResponse.json({ error: "Invalid teamId" }, { status: 400 })
  }

  if (problemId && !UUID_REGEX.test(problemId)) {
    return NextResponse.json({ error: "Invalid problemId" }, { status: 400 })
  }

  let query = supabase
    .from("coding_submissions")
    .select(
      `id, team_id, problem_id, programming_language, status, test_cases_passed, total_test_cases, execution_time_ms, memory_used_mb, score, submission_timestamp, source_code, team:teams(id, team_name, college_name), coding_problem:coding_problems!inner(id, title)`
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

  return NextResponse.json(Array.isArray(data) ? data : [])
}
