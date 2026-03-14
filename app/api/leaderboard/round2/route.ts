import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const supabase = await createClient()

    // Get all teams with Round 1 and Round 2 scores
    const { data, error } = await supabase
      .from("leaderboard_combined")
      .select(
        "id, team_name, college_name, round1_score, round2_score, total_score, penalties"
      )
      .order("total_score", { ascending: false })
      .order("team_name", { ascending: true })

    if (error) {
      console.error("Leaderboard fetch error:", error)
      return NextResponse.json(
        { error: "Failed to fetch leaderboard" },
        { status: 500 }
      )
    }

    // Get current user if authenticated for ranking
    const {
      data: { user },
    } = await supabase.auth.getUser()

    let userTeamRank: number | null = null
    if (user) {
      const userTeamIndex = (data || []).findIndex((team) => team.id === user.id)
      if (userTeamIndex !== -1) {
        userTeamRank = userTeamIndex + 1
      }
    }

    return NextResponse.json({
      teams: data || [],
      userTeamRank,
      totalTeams: (data || []).length,
    })
  } catch (error) {
    console.error("Leaderboard error:", error)
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    )
  }
}
