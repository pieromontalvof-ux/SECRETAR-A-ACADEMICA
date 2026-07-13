/*
# Create Institutional Schema for Academic Video Conferencing System

## Summary
Creates a complete schema for an institutional academic video conferencing and voting system.
Users have roles (Dean, Docente, Estudiante) with different permissions.
Deans can create and manage meetings; others can only join.
All data is scoped to authenticated users with proper RLS policies.

## New Tables
- `profiles`: user profiles with role (dean/docente/estudiante)
- `meetings`: video conference meetings created by deans
- `meeting_participants`: tracks who joined which meeting
- `agenda_items`: meeting agenda items
- `resolutions`: votable resolutions with status
- `votes`: individual votes with tiebreaker support

## Modified Tables
- `chat_messages`: added meeting_id column

## Security
- RLS enabled on all tables with authenticated-only access.
- Role-based policies for dean-only actions (create meetings, agenda, resolutions).
*/

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('dean', 'docente', 'estudiante')),
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Meetings table
CREATE TABLE IF NOT EXISTS meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  room_code text UNIQUE NOT NULL,
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'ended')),
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Meeting participants
CREATE TABLE IF NOT EXISTS meeting_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  left_at timestamptz,
  UNIQUE (meeting_id, user_id)
);

-- Agenda items
CREATE TABLE IF NOT EXISTS agenda_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  order_index integer NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'discussing', 'resolved')),
  created_at timestamptz DEFAULT now()
);

-- Resolutions
CREATE TABLE IF NOT EXISTS resolutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  agenda_item_id uuid REFERENCES agenda_items(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'voting', 'approved', 'rejected', 'standby')),
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

-- Votes
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resolution_id uuid NOT NULL REFERENCES resolutions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id),
  vote text NOT NULL CHECK (vote IN ('yes', 'no', 'abstain')),
  justification text,
  is_tiebreaker boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE (resolution_id, user_id)
);

-- Add meeting_id to chat_messages if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'chat_messages' AND column_name = 'meeting_id') THEN
    ALTER TABLE chat_messages ADD COLUMN meeting_id uuid REFERENCES meetings(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS meetings_room_code_idx ON meetings (room_code);
CREATE INDEX IF NOT EXISTS meetings_created_by_idx ON meetings (created_by);
CREATE INDEX IF NOT EXISTS meetings_status_idx ON meetings (status);
CREATE INDEX IF NOT EXISTS meeting_participants_meeting_idx ON meeting_participants (meeting_id);
CREATE INDEX IF NOT EXISTS meeting_participants_user_idx ON meeting_participants (user_id);
CREATE INDEX IF NOT EXISTS agenda_items_meeting_idx ON agenda_items (meeting_id);
CREATE INDEX IF NOT EXISTS resolutions_meeting_idx ON resolutions (meeting_id);
CREATE INDEX IF NOT EXISTS votes_resolution_idx ON votes (resolution_id);

-- RLS for profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- RLS for meetings
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "meetings_select" ON meetings;
CREATE POLICY "meetings_select" ON meetings FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "meetings_insert" ON meetings;
CREATE POLICY "meetings_insert" ON meetings FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = created_by AND role = 'dean' AND auth.uid() = id)
  );

DROP POLICY IF EXISTS "meetings_update" ON meetings;
CREATE POLICY "meetings_update" ON meetings FOR UPDATE
  TO authenticated USING (auth.uid() = created_by OR EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'dean'
  ));

-- RLS for meeting_participants
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "participants_select" ON meeting_participants;
CREATE POLICY "participants_select" ON meeting_participants FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "participants_insert" ON meeting_participants;
CREATE POLICY "participants_insert" ON meeting_participants FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "participants_update" ON meeting_participants;
CREATE POLICY "participants_update" ON meeting_participants FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- RLS for agenda_items
ALTER TABLE agenda_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agenda_select" ON agenda_items;
CREATE POLICY "agenda_select" ON agenda_items FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "agenda_insert" ON agenda_items;
CREATE POLICY "agenda_insert" ON agenda_items FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM meetings m JOIN profiles p ON m.created_by = p.id WHERE m.id = meeting_id AND p.id = auth.uid() AND p.role = 'dean')
  );

DROP POLICY IF EXISTS "agenda_update" ON agenda_items;
CREATE POLICY "agenda_update" ON agenda_items FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM meetings m JOIN profiles p ON m.created_by = p.id WHERE m.id = meeting_id AND p.id = auth.uid() AND p.role = 'dean')
  );

-- RLS for resolutions
ALTER TABLE resolutions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "resolutions_select" ON resolutions;
CREATE POLICY "resolutions_select" ON resolutions FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "resolutions_insert" ON resolutions;
CREATE POLICY "resolutions_insert" ON resolutions FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = created_by AND role = 'dean' AND auth.uid() = id)
  );

DROP POLICY IF EXISTS "resolutions_update" ON resolutions;
CREATE POLICY "resolutions_update" ON resolutions FOR UPDATE
  TO authenticated USING (auth.uid() = created_by);

-- RLS for votes
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "votes_select" ON votes;
CREATE POLICY "votes_select" ON votes FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "votes_insert" ON votes;
CREATE POLICY "votes_insert" ON votes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "votes_update" ON votes;
CREATE POLICY "votes_update" ON votes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id);

-- Update chat_messages policies - remove old anon policies
DROP POLICY IF EXISTS "anon_select_chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "anon_insert_chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "anon_update_chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "anon_delete_chat_messages" ON chat_messages;

DROP POLICY IF EXISTS "chat_select" ON chat_messages;
CREATE POLICY "chat_select" ON chat_messages FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "chat_insert" ON chat_messages;
CREATE POLICY "chat_insert" ON chat_messages FOR INSERT
  TO authenticated WITH CHECK (true);

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'estudiante')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
