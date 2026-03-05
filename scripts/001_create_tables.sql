-- Create teams table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  team_name TEXT NOT NULL,
  college_name TEXT NOT NULL,
  email TEXT NOT NULL,
  score INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

-- Teams can read their own data
CREATE POLICY "teams_select_own" ON public.teams FOR SELECT USING (auth.uid() = id);
-- Teams can insert their own data
CREATE POLICY "teams_insert_own" ON public.teams FOR INSERT WITH CHECK (auth.uid() = id);
-- Teams can update their own data
CREATE POLICY "teams_update_own" ON public.teams FOR UPDATE USING (auth.uid() = id);
-- Everyone can read all teams for leaderboard
CREATE POLICY "teams_select_all" ON public.teams FOR SELECT USING (true);

-- Create answers table
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL,
  selected_option TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(team_id, question_id)
);

ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "answers_select_own" ON public.answers FOR SELECT USING (auth.uid() = team_id);
CREATE POLICY "answers_insert_own" ON public.answers FOR INSERT WITH CHECK (auth.uid() = team_id);
CREATE POLICY "answers_update_own" ON public.answers FOR UPDATE USING (auth.uid() = team_id);

-- Create easter_eggs table
CREATE TABLE IF NOT EXISTS public.easter_eggs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  egg_name TEXT NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(team_id, egg_name)
);

ALTER TABLE public.easter_eggs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "easter_eggs_select_own" ON public.easter_eggs FOR SELECT USING (auth.uid() = team_id);
CREATE POLICY "easter_eggs_insert_own" ON public.easter_eggs FOR INSERT WITH CHECK (auth.uid() = team_id);

-- Auto-create team profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.teams (id, team_name, college_name, email)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data ->> 'team_name', 'Unknown Team'),
    COALESCE(new.raw_user_meta_data ->> 'college_name', 'Unknown College'),
    new.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
