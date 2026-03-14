-- ============================================================
-- 004: Coding Round - Round 2 Tables and Policies
-- Run this in the Supabase SQL editor
-- ============================================================

-- 1. Coding Problems Table
CREATE TABLE IF NOT EXISTS public.coding_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  time_limit_ms INTEGER DEFAULT 5000,
  memory_limit_mb INTEGER DEFAULT 256,
  sample_test_cases JSONB NOT NULL DEFAULT '[]',
  hidden_test_cases JSONB NOT NULL DEFAULT '[]',
  max_score INTEGER DEFAULT 100,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.coding_problems ENABLE ROW LEVEL SECURITY;

-- Everyone can read published problems (sample tests only)
CREATE POLICY "problems_read_published"
  ON public.coding_problems FOR SELECT
  USING (is_published = true);

-- Admins can read all problems (with hidden tests) - handled by service role


-- 2. Coding Submissions Table
CREATE TABLE IF NOT EXISTS public.coding_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  problem_id UUID NOT NULL REFERENCES public.coding_problems(id) ON DELETE CASCADE,
  programming_language TEXT NOT NULL CHECK (programming_language IN ('python', 'java', 'c', 'cpp')),
  source_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'success', 'compilation_error', 'runtime_error', 'timeout', 'wrong_answer')),
  test_cases_passed INTEGER DEFAULT 0,
  total_test_cases INTEGER DEFAULT 0,
  execution_time_ms INTEGER,
  memory_used_mb INTEGER,
  score INTEGER DEFAULT 0,
  submission_timestamp TIMESTAMPTZ DEFAULT now()
);

-- If the schema already has a uniqueness constraint, remove it so each submission is stored.
ALTER TABLE public.coding_submissions
  DROP CONSTRAINT IF EXISTS coding_submissions_team_id_problem_id_key;

ALTER TABLE public.coding_submissions ENABLE ROW LEVEL SECURITY;

-- Teams can read only their own submissions
CREATE POLICY "submissions_select_own"
  ON public.coding_submissions FOR SELECT
  USING (auth.uid() = team_id);

-- Teams can insert their own submissions
CREATE POLICY "submissions_insert_own"
  ON public.coding_submissions FOR INSERT
  WITH CHECK (auth.uid() = team_id);

-- Teams can update their own submissions
CREATE POLICY "submissions_update_own"
  ON public.coding_submissions FOR UPDATE
  USING (auth.uid() = team_id);

-- Admins can read all submissions via service role


-- 3. Coding Round Config Table
CREATE TABLE IF NOT EXISTS public.coding_round_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  is_started BOOLEAN DEFAULT false,
  is_finished BOOLEAN DEFAULT false,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER DEFAULT 120,
  qualifying_teams INTEGER DEFAULT 10,
  updated_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.coding_round_config (id, is_started, is_finished)
VALUES (1, false, false)
ON CONFLICT (id) DO NOTHING;

-- Ensure qualifying_teams has a default value for existing rows
UPDATE public.coding_round_config
SET qualifying_teams = 10
WHERE qualifying_teams IS NULL;

ALTER TABLE public.coding_round_config ENABLE ROW LEVEL SECURITY;

-- Anyone can read the round config (needed for timer)
CREATE POLICY "round_config_read_all"
  ON public.coding_round_config FOR SELECT
  USING (true);

-- Admins can update via service role


-- 4. Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_coding_submissions_team_id
  ON public.coding_submissions(team_id);

CREATE INDEX IF NOT EXISTS idx_coding_submissions_problem_id
  ON public.coding_submissions(problem_id);

CREATE INDEX IF NOT EXISTS idx_coding_submissions_status
  ON public.coding_submissions(status);

CREATE INDEX IF NOT EXISTS idx_coding_problems_published
  ON public.coding_problems(is_published);


-- 5. Create a view for leaderboard combining scores
-- Round 2 score is based on the best submission score per problem for each team.
CREATE OR REPLACE VIEW public.leaderboard_combined AS
SELECT
  t.id,
  t.team_name,
  t.college_name,
  t.score as round1_score,
  t.penalties,
  COALESCE((
    SELECT SUM(best_score)
    FROM (
      SELECT MAX(score) AS best_score
      FROM public.coding_submissions
      WHERE team_id = t.id AND status = 'success'
      GROUP BY problem_id
    ) AS best_per_problem
  ), 0) AS round2_score,
  t.score + COALESCE((
    SELECT SUM(best_score)
    FROM (
      SELECT MAX(score) AS best_score
      FROM public.coding_submissions
      WHERE team_id = t.id AND status = 'success'
      GROUP BY problem_id
    ) AS best_per_problem
  ), 0) AS total_score,
  t.created_at
FROM public.teams t
ORDER BY total_score DESC, t.team_name ASC;

-- Allow read access to this view
ALTER VIEW public.leaderboard_combined OWNER TO postgres;
