import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminRequest } from '@/lib/admin/session'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { teamId, delta } = await req.json()

  if (!teamId || typeof delta !== 'number') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data: team } = await supabase
    .from('teams')
    .select('score')
    .eq('id', teamId)
    .single()

  if (!team) {
    return NextResponse.json({ error: 'Team not found' }, { status: 404 })
  }

  const newScore = Math.max(0, (team.score ?? 0) + delta)

  await supabase
    .from('teams')
    .update({ score: newScore })
    .eq('id', teamId)

  return NextResponse.json({ score: newScore })
}
