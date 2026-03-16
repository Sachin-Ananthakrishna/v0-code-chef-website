import type { SupabaseClient } from "@supabase/supabase-js"

export type ActiveRound = "round1" | "round2" | "none"

export interface RoundState {
  round1Active: boolean
  round2Active: boolean
  activeRound: ActiveRound
  conflict: boolean
}

export async function getRoundState(supabase: SupabaseClient): Promise<RoundState> {
  const [{ data: competitionState }, { data: round2Config }] = await Promise.all([
    supabase
      .from("competition_state")
      .select("is_started")
      .eq("id", 1)
      .single(),
    supabase
      .from("coding_round_config")
      .select("is_started")
      .eq("id", 1)
      .single(),
  ])

  const round1Active = Boolean(competitionState?.is_started)
  const round2Active = Boolean(round2Config?.is_started)
  const conflict = round1Active && round2Active

  let activeRound: ActiveRound = "none"
  if (round1Active && !round2Active) {
    activeRound = "round1"
  } else if (round2Active && !round1Active) {
    activeRound = "round2"
  }

  return {
    round1Active,
    round2Active,
    activeRound,
    conflict,
  }
}
