import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { verifyAdminRequest } from "@/lib/admin/session"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabase = createAdminClient()

  // Reset per-round leaderboard scores and penalties.
  const { error: scoreError } = await supabase
    .from("leaderboard")
    .update({ round1_score: 0, round1_penalties: 0, round2_score: 0, round2_penalties: 0 })

  if (scoreError) {
    return NextResponse.json({ error: scoreError.message }, { status: 500 })
  }

  const { error: submissionsError } = await supabase.from("coding_submissions").delete()

  if (submissionsError) {
    return NextResponse.json({ error: submissionsError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
