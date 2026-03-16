import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { getRoundState } from "@/lib/round-state"

export async function GET() {
  try {
    const supabase = await createClient()
    const roundState = await getRoundState(supabase)
    const isRound2 = roundState.activeRound === "round2"

    if (roundState.activeRound === "none") {
      return NextResponse.json({
        activeRound: "none",
        teams: [],
        userTeamRank: null,
        totalTeams: 0,
      })
    }

    const { data, error } = await supabase
      .from("leaderboard")
      .select(
        "team_id, round1_score, round1_penalties, round2_score, round2_penalties, teams!inner(id, team_name, college_name)"
      )

    if (error) {
      console.error("Leaderboard fetch error:", error)
      return NextResponse.json(
        { error: "Failed to fetch leaderboard" },
        { status: 500 }
      )
    }

    const teams = (data ?? []).map((row: any) => ({
      id: row.team_id,
      team_name: row.teams?.team_name ?? "Unknown Team",
      college_name: row.teams?.college_name ?? "Unknown College",
      score: isRound2 ? row.round2_score ?? 0 : row.round1_score ?? 0,
      penalties: isRound2 ? row.round2_penalties ?? 0 : row.round1_penalties ?? 0,
    }))

    const sortedTeams = [...teams].sort((a, b) => {
      const scoreDiff = (b.score ?? 0) - (a.score ?? 0)
      if (scoreDiff !== 0) return scoreDiff

      const penaltyDiff = (a.penalties ?? 0) - (b.penalties ?? 0)
      if (penaltyDiff !== 0) return penaltyDiff

      return a.team_name.localeCompare(b.team_name)
    })

    // Get current user if authenticated for ranking
    const {
      data: { user },
    } = await supabase.auth.getUser()

    let userTeamRank: number | null = null
    if (user) {
      const userTeamIndex = sortedTeams.findIndex((team) => team.id === user.id)
      if (userTeamIndex !== -1) {
        userTeamRank = userTeamIndex + 1
      }
    }

    return NextResponse.json({
      activeRound: roundState.activeRound,
      teams: sortedTeams,
      userTeamRank,
      totalTeams: sortedTeams.length,
    })
  } catch (error) {
    console.error("Leaderboard error:", error)
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    )
  }
}
