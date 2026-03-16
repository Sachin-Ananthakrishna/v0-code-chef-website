import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminRequest } from '@/lib/admin/session'
import { getRoundState } from '@/lib/round-state'

export const runtime = 'nodejs'

/** Public: anyone can read the competition flag */
export async function GET() {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('competition_state')
    .select('is_started, started_at')
    .eq('id', 1)
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data ?? { is_started: false })
}

/** Admin only: start or stop the competition */
export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { is_started } = await req.json()
  if (typeof is_started !== 'boolean') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const supabase = createAdminClient()

  if (is_started) {
    const { error: closeRound2Error } = await supabase
      .from('coding_round_config')
      .update({
        is_started: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)

    if (closeRound2Error) {
      return NextResponse.json({ error: closeRound2Error.message }, { status: 500 })
    }
  }

  const { error } = await supabase
    .from('competition_state')
    .update({
      is_started,
      started_at: is_started ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const roundState = await getRoundState(supabase)
  return NextResponse.json({ success: true, ...roundState })
}
