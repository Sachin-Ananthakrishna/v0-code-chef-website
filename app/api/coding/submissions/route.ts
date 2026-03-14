import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Optional filter by problem ID
    const problemId = req.nextUrl.searchParams.get("problemId")

    let query = supabase
      .from("coding_submissions")
      .select(
        `
        id,
        team_id,
        problem_id,
        programming_language,
        status,
        test_cases_passed,
        total_test_cases,
        execution_time_ms,
        memory_used_mb,
        score,
        submission_timestamp,
        coding_problems (id, title, difficulty, max_score)
        `
      )
      .eq("team_id", user.id)
      .order("submission_timestamp", { ascending: false })

    if (problemId) {
      query = query.eq("problem_id", problemId)
    }

    const { data, error } = await query

    if (error) {
      console.error("Submissions fetch error:", error)
      return NextResponse.json(
        { error: "Failed to fetch submissions" },
        { status: 500 }
      )
    }

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("Submissions error:", error)
    return NextResponse.json(
      { error: "Failed to fetch submissions" },
      { status: 500 }
    )
  }
}
