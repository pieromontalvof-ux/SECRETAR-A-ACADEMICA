/*
# Create chat_messages table

## Summary
Creates a persistent chat messages table for the video conferencing application.
Chat messages are scoped to rooms and visible to all participants in a session.
This is a single-tenant no-auth app, so all data is publicly readable/writable
via the anon key.

## New Tables
- `chat_messages`
  - `id` (uuid, primary key, auto-generated)
  - `room_id` (text, not null) — identifies which conference room the message belongs to
  - `user_id` (text, not null) — ephemeral client-generated user identifier
  - `user_name` (text, not null) — display name chosen by the participant
  - `message` (text, not null) — message content
  - `created_at` (timestamptz, default now()) — message timestamp

## Security
- RLS enabled on `chat_messages`.
- All four CRUD policies grant access to both `anon` and `authenticated` roles
  since there is no sign-in screen (no `auth.uid()` required).
- `USING (true)` is intentional: chat in a shared room is inherently public to
  all participants; no per-user isolation is needed.

## Notes
1. room_id is a plain text field (not a UUID) so users can share human-readable room codes.
2. user_id is a plain text field (client-generated UUID) — not linked to auth.users.
3. Index on room_id + created_at enables fast chronological message fetching per room.
*/

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id text NOT NULL,
  user_id text NOT NULL,
  user_name text NOT NULL,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS chat_messages_room_created_idx
  ON chat_messages (room_id, created_at ASC);

DROP POLICY IF EXISTS "anon_select_chat_messages" ON chat_messages;
CREATE POLICY "anon_select_chat_messages" ON chat_messages FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_chat_messages" ON chat_messages;
CREATE POLICY "anon_insert_chat_messages" ON chat_messages FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_chat_messages" ON chat_messages;
CREATE POLICY "anon_update_chat_messages" ON chat_messages FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_chat_messages" ON chat_messages;
CREATE POLICY "anon_delete_chat_messages" ON chat_messages FOR DELETE
  TO anon, authenticated USING (true);
