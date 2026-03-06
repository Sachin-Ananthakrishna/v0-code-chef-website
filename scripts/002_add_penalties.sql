-- Add penalties tracking column to teams table
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS penalties INTEGER DEFAULT 0;
