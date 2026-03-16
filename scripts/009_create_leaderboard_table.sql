-- 009: Create leaderboard table with per-round scores and team linkage
-- Safe to run multiple times in Supabase SQL editor.

CREATE TABLE IF NOT EXISTS public.leaderboard (
  team_id UUID PRIMARY KEY REFERENCES public.teams(id) ON DELETE CASCADE,
  round1_score INTEGER NOT NULL DEFAULT 0,
  round2_score INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_round1_score ON public.leaderboard (round1_score DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_round2_score ON public.leaderboard (round2_score DESC);

CREATE OR REPLACE FUNCTION public.set_leaderboard_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leaderboard_set_updated_at ON public.leaderboard;
CREATE TRIGGER leaderboard_set_updated_at
  BEFORE UPDATE ON public.leaderboard
  FOR EACH ROW
  EXECUTE FUNCTION public.set_leaderboard_updated_at();

-- Ensure every team has a leaderboard row.
INSERT INTO public.leaderboard (team_id, round1_score, round2_score)
SELECT t.id, COALESCE(t.score, 0), 0
FROM public.teams t
ON CONFLICT (team_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.create_leaderboard_row_for_team()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.leaderboard (team_id)
  VALUES (NEW.id)
  ON CONFLICT (team_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_team_created_leaderboard ON public.teams;
CREATE TRIGGER on_team_created_leaderboard
  AFTER INSERT ON public.teams
  FOR EACH ROW
  EXECUTE FUNCTION public.create_leaderboard_row_for_team();

ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "leaderboard_select_all" ON public.leaderboard;
CREATE POLICY "leaderboard_select_all"
  ON public.leaderboard FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "leaderboard_insert_own" ON public.leaderboard;
CREATE POLICY "leaderboard_insert_own"
  ON public.leaderboard FOR INSERT
  WITH CHECK (auth.uid() = team_id);

DROP POLICY IF EXISTS "leaderboard_update_own" ON public.leaderboard;
CREATE POLICY "leaderboard_update_own"
  ON public.leaderboard FOR UPDATE
  USING (auth.uid() = team_id)
  WITH CHECK (auth.uid() = team_id);

GRANT SELECT, INSERT, UPDATE ON public.leaderboard TO authenticated;
GRANT SELECT ON public.leaderboard TO anon;
