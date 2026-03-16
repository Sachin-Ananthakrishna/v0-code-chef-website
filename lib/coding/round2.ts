import type { SupabaseClient } from '@supabase/supabase-js'
import { getRoundState } from '@/lib/round-state'

export interface Round2Config {
  id: number
  is_started: boolean
  is_finished: boolean
  start_time: string | null
  end_time: string | null
  duration_minutes: number | null
  qualifying_teams: number
  updated_at: string | null
}

export interface Round2AccessResult {
  allowed: boolean
  reason?: string
  config?: Round2Config
}

export async function getRound2Config(
  supabase: SupabaseClient
): Promise<Round2Config | null> {
  const { data, error } = await supabase
    .from('coding_round_config')
    .select('*')
    .eq('id', 1)
    .single()

  if (error || !data) {
    return null
  }

  return data as Round2Config
}

export async function getQualifiedTeamIds(
  supabase: SupabaseClient,
  limit: number
): Promise<string[]> {
  if (limit <= 0) return []

  const { data, error } = await supabase
    .from('leaderboard')
    .select('team_id, round1_score, round1_penalties')

  if (error || !data) return []

  const sorted = [...data].sort((a: any, b: any) => {
    const scoreDiff = (b.round1_score ?? 0) - (a.round1_score ?? 0)
    if (scoreDiff !== 0) return scoreDiff

    const penaltiesA = a.round1_penalties ?? 0
    const penaltiesB = b.round1_penalties ?? 0
    return penaltiesA - penaltiesB
  })

  return sorted.slice(0, limit).map((row: any) => row.team_id)
}

export async function ensureTeamCanAccessRound2(
  supabase: SupabaseClient,
  teamId: string
): Promise<Round2AccessResult> {
  const roundState = await getRoundState(supabase)
  if (roundState.conflict) {
    return { allowed: false, reason: 'Invalid round state. Contact admin.' }
  }

  if (roundState.activeRound !== 'round2') {
    return { allowed: false, reason: 'Round 2 is not open yet' }
  }

  const config = await getRound2Config(supabase)
  if (!config) {
    return { allowed: false, reason: 'Round 2 configuration not found' }
  }

  if (config.is_finished) {
    return { allowed: false, reason: 'Round 2 has ended', config }
  }

  // If qualifying_teams is 0 or negative, treat it as "open to all"
  if (!config.qualifying_teams || config.qualifying_teams <= 0) {
    return { allowed: true, config }
  }

  const qualifiedIds = await getQualifiedTeamIds(supabase, config.qualifying_teams)
  const isQualified = qualifiedIds.includes(teamId)

  return {
    allowed: isQualified,
    reason: isQualified ? undefined : 'You did not qualify for Round 2',
    config,
  }
}
