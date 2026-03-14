import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminRequest } from '@/lib/admin/session'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  
  try {
    const { data, error } = await supabase
      .from('leaderboard_combined')
      .select('id, team_name, college_name, round1_score, round2_score, total_score, penalties')
      .order('total_score', { ascending: false })

    if (error) {
      console.error('Leaderboard view error:', error)
      
      // Fallback: try without penalties column
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('leaderboard_combined')
        .select('id, team_name, college_name, round1_score, round2_score, total_score')
        .order('total_score', { ascending: false })
      
      if (fallbackError) {
        return NextResponse.json({ error: fallbackError.message }, { status: 500 })
      }
      
      // Add penalties as 0 if missing
      const dataWithPenalties = (fallbackData ?? []).map(item => ({
        ...item,
        penalties: 0
      }))
      
      return NextResponse.json(dataWithPenalties ?? [])
    }

    return NextResponse.json(data ?? [])
  } catch (err) {
    console.error('Leaderboard fetch exception:', err)
    return NextResponse.json({ error: 'Failed to fetch leaderboard' }, { status: 500 })
  }
}

