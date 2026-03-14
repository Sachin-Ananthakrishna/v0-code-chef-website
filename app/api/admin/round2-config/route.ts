import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { verifyAdminRequest } from "@/lib/admin/session"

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
    console.log("Round 2 config update request body:", body)
    
    const { is_started, is_finished, qualifying_teams, duration_minutes } = body

    const updates: Record<string, unknown> = {}

    // Only add fields that are explicitly provided and are the correct type
    if (is_started !== undefined && typeof is_started === "boolean") {
      updates.is_started = is_started
      console.log("Adding is_started:", is_started)
    }
    if (is_finished !== undefined && typeof is_finished === "boolean") {
      updates.is_finished = is_finished
      console.log("Adding is_finished:", is_finished)
    }
    if (qualifying_teams !== undefined && typeof qualifying_teams === "number") {
      updates.qualifying_teams = qualifying_teams
      console.log("Adding qualifying_teams:", qualifying_teams)
    }
    if (duration_minutes !== undefined && typeof duration_minutes === "number") {
      updates.duration_minutes = duration_minutes
      console.log("Adding duration_minutes:", duration_minutes)
    }

    // Check if there are actually any updates to make
    if (Object.keys(updates).length === 0) {
      console.warn("No valid fields provided to update. Body was:", body)
      return NextResponse.json(
        { error: "No valid fields provided to update" },
        { status: 400 }
      )
    }

    // Always update the timestamp
    updates.updated_at = new Date().toISOString()
    console.log("Final updates object:", updates)

    const supabase = createAdminClient()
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

    console.log("Round 2 config updated successfully:", data)
    return NextResponse.json(data)
  } catch (err) {
    console.error("Round 2 config update exception:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: `Failed to update configuration: ${errorMessage}` }, { status: 500 })
  }
}
