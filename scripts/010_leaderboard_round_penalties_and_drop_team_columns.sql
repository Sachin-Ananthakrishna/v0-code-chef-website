-- 010: Move all score/penalty state to leaderboard and drop legacy team columns.
-- Safe to run multiple times in Supabase SQL Editor.

-- 1) Ensure leaderboard table exists with the target structure.
CREATE TABLE IF NOT EXISTS public.leaderboard (
  team_id UUID PRIMARY KEY REFERENCES public.teams(id) ON DELETE CASCADE,
  round1_score INTEGER NOT NULL DEFAULT 0,
  round1_penalties INTEGER NOT NULL DEFAULT 0,
  round2_score INTEGER NOT NULL DEFAULT 0,
  round2_penalties INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2) Ensure required columns exist with defaults.
ALTER TABLE public.leaderboard
  ADD COLUMN IF NOT EXISTS round1_score INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS round1_penalties INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS round2_score INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS round2_penalties INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 3) Enforce not-null/default for resilience across older schemas.
ALTER TABLE public.leaderboard
  ALTER COLUMN round1_score SET DEFAULT 0,
  ALTER COLUMN round1_score SET NOT NULL,
  ALTER COLUMN round1_penalties SET DEFAULT 0,
  ALTER COLUMN round1_penalties SET NOT NULL,
  ALTER COLUMN round2_score SET DEFAULT 0,
  ALTER COLUMN round2_score SET NOT NULL,
  ALTER COLUMN round2_penalties SET DEFAULT 0,
  ALTER COLUMN round2_penalties SET NOT NULL,
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

-- 4) Add/refresh useful indexes.
CREATE INDEX IF NOT EXISTS idx_leaderboard_round1_score_penalty
  ON public.leaderboard (round1_score DESC, round1_penalties ASC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_round2_score_penalty
  ON public.leaderboard (round2_score DESC, round2_penalties ASC);

-- 5) Ensure every team has a leaderboard row.
INSERT INTO public.leaderboard (team_id)
SELECT t.id
FROM public.teams t
ON CONFLICT (team_id) DO NOTHING;

-- 6) Migrate legacy values from teams table if those columns still exist.
DO $$
DECLARE
  has_team_score BOOLEAN;
  has_team_penalties BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'teams'
      AND column_name = 'score'
  ) INTO has_team_score;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'teams'
      AND column_name = 'penalties'
  ) INTO has_team_penalties;

  IF has_team_score THEN
    EXECUTE $sql$
      UPDATE public.leaderboard lb
      SET round1_score = COALESCE(t.score, 0)
      FROM public.teams t
      WHERE t.id = lb.team_id
    $sql$;
  END IF;

  IF has_team_penalties THEN
    EXECUTE $sql$
      UPDATE public.leaderboard lb
      SET round1_penalties = COALESCE(t.penalties, 0)
      FROM public.teams t
      WHERE t.id = lb.team_id
    $sql$;
  END IF;
END
$$;

-- 7) Keep updated_at current on update.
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

-- 8) Ensure future teams get a leaderboard row.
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

-- 9) Ensure PK/FK constraints are present.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'leaderboard_pkey'
  ) THEN
    ALTER TABLE public.leaderboard
      ADD CONSTRAINT leaderboard_pkey PRIMARY KEY (team_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'leaderboard_team_id_fkey'
  ) THEN
    ALTER TABLE public.leaderboard
      ADD CONSTRAINT leaderboard_team_id_fkey
      FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;
  END IF;
END
$$;

-- 10) RLS and grants (idempotent).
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

-- 11) Drop legacy teams columns now that data has been migrated.
ALTER TABLE public.teams DROP COLUMN IF EXISTS score;
ALTER TABLE public.teams DROP COLUMN IF EXISTS penalties;
