import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { getRoundState } from "@/lib/round-state"

export async function GET() {
  try {
    const supabase = await createClient()
    const roundState = await getRoundState(supabase)

    return NextResponse.json(roundState)
  } catch (error) {
    console.error("Failed to fetch round state:", error)
    return NextResponse.json(
      { error: "Failed to fetch round state" },
      { status: 500 }
    )
  }
}
