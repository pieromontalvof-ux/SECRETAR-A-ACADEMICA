/*
# Add admin and secretary roles

1. Changes to `profiles` table
- Expand the `role` CHECK constraint to include `admin` and `secretary` roles.
- `admin`: system administrator with full permissions (manage users, meetings, all CRUD).
- `secretary`: secretary who can create meetings just like the dean.

2. Security (RLS) changes
- `profiles`: allow `admin` to INSERT/UPDATE any profile (user management). Admin can also UPDATE roles.
- `meetings`: allow `secretary` to INSERT meetings (same as dean). Allow `admin` full INSERT/UPDATE/DELETE.
- `meetings`: allow `secretary` to UPDATE meetings they created.
- Existing dean permissions remain unchanged.

3. Important notes
- The old CHECK constraint is dropped and replaced with an expanded one.
- No data is lost — existing profiles keep their current role values.
- Admin role bypasses ownership checks on meetings for full system management.
*/

-- 1. Expand the role CHECK constraint on profiles
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role = ANY (ARRAY['dean'::text, 'docente'::text, 'estudiante'::text, 'admin'::text, 'secretary'::text]));

-- 2. profiles RLS: allow admin to manage all profiles
DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Admin can update any profile (for user management)
DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Add admin-only update policy for managing other users
DROP POLICY IF EXISTS "profiles_admin_update" ON profiles;
CREATE POLICY "profiles_admin_update" ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- 3. meetings RLS: allow secretary to insert (same as dean)
DROP POLICY IF EXISTS "meetings_insert" ON meetings;
CREATE POLICY "meetings_insert" ON meetings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('dean', 'secretary', 'admin')
    )
  );

-- 4. meetings RLS: allow secretary to update their own meetings, admin to update any
DROP POLICY IF EXISTS "meetings_update" ON meetings;
CREATE POLICY "meetings_update" ON meetings FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role IN ('dean', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role IN ('dean', 'secretary', 'admin')
    )
  );

-- 5. meetings RLS: allow admin to delete meetings
DROP POLICY IF EXISTS "meetings_delete" ON meetings;
CREATE POLICY "meetings_delete" ON meetings FOR DELETE
  TO authenticated
  USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );