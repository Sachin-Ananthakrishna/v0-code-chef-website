import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { verifyAdminRequest } from "@/lib/admin/session"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabase = createAdminClient()

  // Reset scores, penalties, and optionally clear coding submissions
  const { error: scoreError } = await supabase
    .from("teams")
    .update({ score: 0, penalties: 0 })

  if (scoreError) {
    return NextResponse.json({ error: scoreError.message }, { status: 500 })
  }

  const { error: submissionsError } = await supabase.from("coding_submissions").delete()

  if (submissionsError) {
    return NextResponse.json({ error: submissionsError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
