import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminRequest } from '@/lib/admin/session'
import { getRoundState } from '@/lib/round-state'

export const runtime = 'nodejs'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { teamId, delta } = await req.json()

  if (!teamId || typeof delta !== 'number' || !UUID_REGEX.test(teamId)) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const roundState = await getRoundState(supabase)

  if (roundState.activeRound === 'none') {
    return NextResponse.json({ error: 'No active round for score adjustment' }, { status: 400 })
  }

  const scoreColumn = roundState.activeRound === 'round2' ? 'round2_score' : 'round1_score'

  const { data: team, error: teamError } = await supabase
    .from('leaderboard')
    .select('round1_score, round2_score')
    .eq('team_id', teamId)
    .maybeSingle()

  if (teamError) {
    return NextResponse.json({ error: teamError.message }, { status: 500 })
  }

  if (!team) {
    const { error: createEntryError } = await supabase
      .from('leaderboard')
      .insert({
        team_id: teamId,
        round1_score: 0,
        round1_penalties: 0,
        round2_score: 0,
        round2_penalties: 0,
      })

    if (createEntryError) {
      return NextResponse.json({ error: createEntryError.message }, { status: 500 })
    }

    const newScore = Math.max(0, delta)
    const { error: initialUpdateError } = await supabase
      .from('leaderboard')
      .update({ [scoreColumn]: newScore })
      .eq('team_id', teamId)

    if (initialUpdateError) {
      return NextResponse.json({ error: initialUpdateError.message }, { status: 500 })
    }

    return NextResponse.json({ score: newScore, activeRound: roundState.activeRound })
  }

  const currentScore = scoreColumn === 'round2_score' ? team.round2_score : team.round1_score
  const newScore = Math.max(0, (currentScore ?? 0) + delta)

  const { error: updateError } = await supabase
    .from('leaderboard')
    .update({ [scoreColumn]: newScore })
    .eq('team_id', teamId)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ score: newScore, activeRound: roundState.activeRound })
}
