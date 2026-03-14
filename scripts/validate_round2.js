#!/usr/bin/env node

/**
 * Quick validator for Round 2 gating + leaderboard view logic.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/validate_round2.js
 *
 * This script checks that:
 * 1) Round 2 config exists and is readable.
 * 2) The "top N" qualifying teams in `teams` (score desc, penalties asc) match the
 *    first N rows of the `leaderboard_combined` view.
 *
 * This is not a full end-to-end API test, but it validates the key gating + view logic.
 */

const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function main() {
  console.log('Fetching Round 2 config...')
  const { data: config, error: configError } = await supabase
    .from('coding_round_config')
    .select('*')
    .eq('id', 1)
    .single()

  if (configError) {
    console.error('Failed to load round 2 config:', configError.message)
    process.exit(1)
  }

  console.log('Round 2 config:', config)

  const qualifyingTeams = config.qualifying_teams ?? 0
  console.log('Qualifying teams:', qualifyingTeams)

  if (qualifyingTeams <= 0) {
    console.log('Round 2 is open to all teams (qualifying_teams <= 0).')
  }

  console.log('\nFetching top teams from `teams` table (score desc, penalties asc)...')
  const { data: topTeams, error: teamsError } = await supabase
    .from('teams')
    .select('id, team_name, score, penalties')
    .order('score', { ascending: false })
    .order('penalties', { ascending: true })
    .limit(qualifyingTeams || 10)

  if (teamsError) {
    console.error('Failed to load teams:', teamsError.message)
    process.exit(1)
  }

  const topIds = (topTeams || []).map((t) => t.id)
  console.log('Top team IDs:', topIds)

  console.log('\nFetching leaderboard_combined view...')
  const { data: leaderboard, error: lbError } = await supabase
    .from('leaderboard_combined')
    .select('id, team_name, round1_score, round2_score, total_score')
    .order('total_score', { ascending: false })
    .limit(qualifyingTeams || 10)

  if (lbError) {
    console.error('Failed to load leaderboard_combined:', lbError.message)
    process.exit(1)
  }

  const lbIds = (leaderboard || []).map((t) => t.id)
  console.log('Leaderboard IDs:', lbIds)

  const mismatch = topIds.filter((id) => !lbIds.includes(id))
  if (mismatch.length > 0) {
    console.warn('\n⚠️ Qualification mismatch detected!\nThe following team IDs are in the top teams list but not present in the leaderboard subset:')
    console.warn(mismatch)
  } else {
    console.log('\n✅ Qualification logic appears consistent between teams table ordering and leaderboard_combined view (for the top N).')
  }

  process.exit(0)
}

main().catch((err) => {
  console.error('Unexpected error:', err)
  process.exit(1)
})
