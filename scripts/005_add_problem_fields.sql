-- ============================================================
-- 005: Add missing fields to coding_problems table
-- Run this in the Supabase SQL editor
-- ============================================================

-- Add constraints and solution_code columns to coding_problems
ALTER TABLE IF EXISTS public.coding_problems
ADD COLUMN IF NOT EXISTS constraints TEXT,
ADD COLUMN IF NOT EXISTS solution_code TEXT;

-- Update existing rows to have empty strings for these fields
UPDATE public.coding_problems
SET constraints = COALESCE(constraints, ''),
    solution_code = COALESCE(solution_code, '')
WHERE constraints IS NULL OR solution_code IS NULL;

-- Make them NOT NULL after setting default values
ALTER TABLE public.coding_problems
ALTER COLUMN constraints SET NOT NULL,
ALTER COLUMN solution_code SET NOT NULL;
