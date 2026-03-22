import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { getRoundState } from "@/lib/round-state"

interface SuccessSubmissionRow {
  id: string
  problem_id: string
  team_id: string
  submission_timestamp: string
  teams:
    | {
        team_name: string
      }[]
    | null
  coding_problems:
    | {
        title: string
      }[]
    | null
}

export async function GET() {
  try {
    const supabase = await createClient()
    const roundState = await getRoundState(supabase)

    if (roundState.activeRound !== "round2") {
      return NextResponse.json({ events: [] })
    }

    const admin = createAdminClient()

    const { data, error } = await admin
      .from("coding_submissions")
      .select(
        "id, problem_id, team_id, submission_timestamp, teams(team_name), coding_problems(title)"
      )
      .eq("status", "success")
      .order("submission_timestamp", { ascending: true })

    if (error) {
      console.error("[FirstSolves] Query error:", error)
      return NextResponse.json(
        { error: "Failed to fetch first solve events" },
        { status: 500 }
      )
    }

    const rows = (data ?? []) as SuccessSubmissionRow[]
    const seenProblemIds = new Set<string>()
    const events: Array<{
      id: string
      problemId: string
      problemTitle: string
      teamId: string
      teamName: string
      submissionTimestamp: string
    }> = []

    for (const row of rows) {
      if (!row.problem_id || seenProblemIds.has(row.problem_id)) {
        continue
      }

      seenProblemIds.add(row.problem_id)
      events.push({
        id: row.id,
        problemId: row.problem_id,
        problemTitle: row.coding_problems?.[0]?.title ?? "Unknown Problem",
        teamId: row.team_id,
        teamName: row.teams?.[0]?.team_name ?? "Unknown Team",
        submissionTimestamp: row.submission_timestamp,
      })
    }

    return NextResponse.json({ events })
  } catch (error) {
    console.error("[FirstSolves] Unexpected error:", error)
    return NextResponse.json(
      { error: "Failed to fetch first solve events" },
      { status: 500 }
    )
  }
}
