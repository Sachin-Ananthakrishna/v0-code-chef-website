-- Migration: Fix leaderboard_combined view to ensure all columns are properly defined
-- This recreates the view with explicit column selection

-- Drop the existing view first
DROP VIEW IF EXISTS public.leaderboard_combined CASCADE;

-- Recreate the view with proper column definitions
CREATE VIEW public.leaderboard_combined AS
SELECT
  t.id,
  t.team_name,
  t.college_name,
  t.score as round1_score,
  COALESCE(t.penalties, 0) as penalties,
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

-- Set view owner
ALTER VIEW public.leaderboard_combined OWNER TO postgres;

-- Grant permissions
GRANT SELECT ON public.leaderboard_combined TO authenticated;
GRANT SELECT ON public.leaderboard_combined TO anon;
