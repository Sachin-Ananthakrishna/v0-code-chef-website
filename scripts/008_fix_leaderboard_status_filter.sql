-- Migration: Fix leaderboard_combined view to count all submissions (not just 'success')
-- Previous version incorrectly filtered by status = 'success', missing partial scores
-- This allows partial submissions (some tests passed) to count toward ranking

DROP VIEW IF EXISTS public.leaderboard_combined CASCADE;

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
      WHERE team_id = t.id AND score > 0
      GROUP BY problem_id
    ) AS best_per_problem
  ), 0) AS round2_score,
  t.score + COALESCE((
    SELECT SUM(best_score)
    FROM (
      SELECT MAX(score) AS best_score
      FROM public.coding_submissions
      WHERE team_id = t.id AND score > 0
      GROUP BY problem_id
    ) AS best_per_problem
  ), 0) AS total_score,
  t.created_at
FROM public.teams t
ORDER BY total_score DESC, t.team_name ASC;

ALTER VIEW public.leaderboard_combined OWNER TO postgres;

-- Grant permissions
GRANT SELECT ON public.leaderboard_combined TO authenticated;
GRANT SELECT ON public.leaderboard_combined TO anon;
