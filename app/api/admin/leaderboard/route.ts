import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminRequest } from '@/lib/admin/session'
import { getRoundState } from '@/lib/round-state'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  
  try {
    const roundState = await getRoundState(supabase)
    const penaltyKey = roundState.activeRound === 'round2' ? 'round2_penalties' : 'round1_penalties'

    const { data, error } = await supabase
      .from('leaderboard')
      .select('team_id, round1_score, round1_penalties, round2_score, round2_penalties, teams!inner(id, team_name, college_name)')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const teams = (data ?? []).map((row: any) => ({
      id: row.team_id,
      team_name: row.teams?.team_name ?? "Unknown Team",
      college_name: row.teams?.college_name ?? "Unknown College",
      round1_penalties: row.round1_penalties ?? 0,
      round2_penalties: row.round2_penalties ?? 0,
      penalties: (row as any)[penaltyKey] ?? 0,
      round1_score: row.round1_score ?? 0,
      round2_score: row.round2_score ?? 0,
      total_score: (row.round1_score ?? 0) + (row.round2_score ?? 0),
    }))

    const scoreKey = roundState.activeRound === 'round2' ? 'round2_score' : 'round1_score'
    const sorted = [...teams].sort((a, b) => {
      const scoreDiff = (b as any)[scoreKey] - (a as any)[scoreKey]
      if (scoreDiff !== 0) return scoreDiff

      const penaltyDiff = (a.penalties ?? 0) - (b.penalties ?? 0)
      if (penaltyDiff !== 0) return penaltyDiff

      return a.team_name.localeCompare(b.team_name)
    })

    return NextResponse.json({
      activeRound: roundState.activeRound,
      teams: sorted,
    })
  } catch (err) {
    console.error('Leaderboard fetch exception:', err)
    return NextResponse.json({ error: 'Failed to fetch leaderboard' }, { status: 500 })
  }
}

