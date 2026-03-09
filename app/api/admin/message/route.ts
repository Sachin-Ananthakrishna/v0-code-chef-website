import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminRequest } from '@/lib/admin/session'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { teamId, content } = await req.json()

  if (!content?.trim()) {
    return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
  }

  const supabase = createAdminClient()

  if (teamId === 'all') {
    // Insert a single broadcast row (team_id = null, readable by everyone via RLS)
    const { error } = await supabase
      .from('messages')
      .insert({ team_id: null, content: content.trim() })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
  } else {
    const { error } = await supabase
      .from('messages')
      .insert({ team_id: teamId, content: content.trim() })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
  }

  return NextResponse.json({ success: true })
}
