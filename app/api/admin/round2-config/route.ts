import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { verifyAdminRequest } from "@/lib/admin/session"
import { getRoundState } from "@/lib/round-state"

export const runtime = "nodejs"

export async function GET() {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("coding_round_config")
    .select("*")
    .eq("id", 1)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: "Failed to fetch Round 2 configuration" }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()

    const { is_started, is_finished, qualifying_teams, duration_minutes } = body

    const updates: Record<string, unknown> = {}

    // Only add fields that are explicitly provided and are the correct type
    if (is_started !== undefined && typeof is_started === "boolean") {
      updates.is_started = is_started
    }
    if (is_finished !== undefined && typeof is_finished === "boolean") {
      updates.is_finished = is_finished
    }
    if (qualifying_teams !== undefined && Number.isInteger(qualifying_teams)) {
      if (qualifying_teams < 0) {
        return NextResponse.json(
          { error: "qualifying_teams must be 0 or greater" },
          { status: 400 }
        )
      }
      updates.qualifying_teams = qualifying_teams
    }
    if (duration_minutes !== undefined && Number.isInteger(duration_minutes)) {
      if (duration_minutes <= 0) {
        return NextResponse.json(
          { error: "duration_minutes must be greater than 0" },
          { status: 400 }
        )
      }
      updates.duration_minutes = duration_minutes
    }

    // Check if there are actually any updates to make
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided to update" },
        { status: 400 }
      )
    }

    // Always update the timestamp
    updates.updated_at = new Date().toISOString()

    const supabase = createAdminClient()

    if (updates.is_started === true) {
      const { error: closeRound1Error } = await supabase
        .from("competition_state")
        .update({
          is_started: false,
          started_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1)

      if (closeRound1Error) {
        return NextResponse.json({ error: closeRound1Error.message }, { status: 500 })
      }
    }

    const { data, error } = await supabase
      .from("coding_round_config")
      .update(updates as any)
      .eq("id", 1)
      .select()
      .single()

    if (error) {
      console.error("Supabase update error:", error)
      return NextResponse.json({ error: error.message || "Database update failed" }, { status: 500 })
    }

    const roundState = await getRoundState(supabase)
    return NextResponse.json({ ...data, ...roundState })
  } catch (err) {
    console.error("Round 2 config update exception:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: `Failed to update configuration: ${errorMessage}` }, { status: 500 })
  }
}
