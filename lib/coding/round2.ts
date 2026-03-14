import type { SupabaseClient } from '@supabase/supabase-js'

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
    .from('teams')
    .select('id')
    .order('score', { ascending: false })
    .order('penalties', { ascending: true })
    .limit(limit)

  if (error || !data) return []

  return data.map((row) => row.id)
}

export async function ensureTeamCanAccessRound2(
  supabase: SupabaseClient,
  teamId: string
): Promise<Round2AccessResult> {
  const config = await getRound2Config(supabase)
  if (!config) {
    return { allowed: false, reason: 'Round 2 configuration not found' }
  }

  if (!config.is_started) {
    return { allowed: false, reason: 'Round 2 is not open yet', config }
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
