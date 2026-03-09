-- ============================================================
-- 003: Admin system tables
-- Run this in the Supabase SQL editor
-- ============================================================

-- 1. Admins table (accessed only via service role key — no RLS)
CREATE TABLE IF NOT EXISTS public.admins (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  username     TEXT        UNIQUE NOT NULL,
  password_hash TEXT       NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Insert the zerone admin account
-- Password: 'gamehost'  (bcrypt cost 10)
INSERT INTO public.admins (username, password_hash)
VALUES (
  'zerone',
  '$2b$10$irzEN6SVNyfbJxBYm2fJZuAmCiwcagD3EFbyooHei5QLb2vUT2g6q'
)
ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;


-- 2. Competition state table (single row, id must be 1)
CREATE TABLE IF NOT EXISTS public.competition_state (
  id          INTEGER     PRIMARY KEY CHECK (id = 1),
  is_started  BOOLEAN     NOT NULL DEFAULT false,
  started_at  TIMESTAMPTZ,
  updated_at  TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.competition_state ENABLE ROW LEVEL SECURITY;

-- Any authenticated (or even anon) user can read the competition flag
CREATE POLICY "public_read_competition_state"
  ON public.competition_state FOR SELECT USING (true);

-- Seed the single control row
INSERT INTO public.competition_state (id, is_started)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;


-- 3. Messages table (admin → teams)
CREATE TABLE IF NOT EXISTS public.messages (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  -- NULL team_id = broadcast to all teams
  team_id    UUID        REFERENCES public.teams(id) ON DELETE CASCADE,
  content    TEXT        NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Teams can read messages addressed specifically to them, or broadcast messages
CREATE POLICY "teams_read_own_messages"
  ON public.messages FOR SELECT
  USING (team_id IS NULL OR auth.uid() = team_id);
