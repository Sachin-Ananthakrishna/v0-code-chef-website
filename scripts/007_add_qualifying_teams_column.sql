-- ============================================================
-- 007: Add qualifying_teams column if it doesn't exist
-- Run this in the Supabase SQL editor if 004 migration wasn't run
-- ============================================================

ALTER TABLE public.coding_round_config
ADD COLUMN IF NOT EXISTS qualifying_teams INTEGER DEFAULT 10;

-- Set default value for existing rows
UPDATE public.coding_round_config
SET qualifying_teams = 10
WHERE qualifying_teams IS NULL;

-- Confirm the column exists
SELECT * FROM public.coding_round_config LIMIT 1;
