/*
# Create voting_results table for final vote escrutinios

## Summary
Adds a `voting_results` table that stores the final tally/escrutinio for each
resolution, separate from the individual `votes` rows. This normalized model
allows auditing individual votes (by docentes/estudiantes) while keeping a
single authoritative result record per resolution. When a vote ends in a tie,
the Dean casts the deciding vote and must provide a justification — that
justification is stored here alongside the `is_tie_breaker` flag.

## New Tables
- `voting_results`
  - `id` (uuid, primary key)
  - `resolution_id` (uuid, FK to resolutions, UNIQUE — one result per resolution)
  - `votes_approved` (int, count of "yes" votes)
  - `votes_rejected` (int, count of "no" votes)
  - `votes_abstained` (int, count of "abstain" votes)
  - `final_decision` (text: 'approved' or 'rejected')
  - `is_tie_breaker` (boolean, default false — true when Dean broke a tie)
  - `decano_justification` (text, nullable — required when is_tie_breaker is true)
  - `created_at` (timestamptz)

## Security
- RLS enabled on `voting_results`.
- SELECT: all authenticated users can read (audit transparency).
- INSERT/UPDATE: only the Dean who created the resolution (via the meeting
  creator) can write results.

## Important Notes
1. This table is a companion to `votes`, not a replacement. Individual votes
   remain in `votes`; the aggregate escrutinio lives here.
2. The UNIQUE constraint on `resolution_id` ensures exactly one result per
   resolution.
3. A CHECK constraint enforces that if `is_tie_breaker` is true, then
   `decano_justification` must not be null or empty.
*/

CREATE TABLE IF NOT EXISTS voting_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resolution_id uuid NOT NULL UNIQUE REFERENCES resolutions(id) ON DELETE CASCADE,
  votes_approved integer NOT NULL DEFAULT 0,
  votes_rejected integer NOT NULL DEFAULT 0,
  votes_abstained integer NOT NULL DEFAULT 0,
  final_decision text NOT NULL CHECK (final_decision IN ('approved', 'rejected')),
  is_tie_breaker boolean NOT NULL DEFAULT false,
  decano_justification text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT tie_breaker_requires_justification CHECK (
    is_tie_breaker = false OR (decano_justification IS NOT NULL AND btrim(decano_justification) <> '')
  )
);

ALTER TABLE voting_results ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS voting_results_resolution_idx ON voting_results (resolution_id);

-- SELECT: all authenticated users can read results (audit transparency)
DROP POLICY IF EXISTS "voting_results_select" ON voting_results;
CREATE POLICY "voting_results_select" ON voting_results FOR SELECT
  TO authenticated USING (true);

-- INSERT: only the Dean who created the resolution can insert a result
DROP POLICY IF EXISTS "voting_results_insert" ON voting_results;
CREATE POLICY "voting_results_insert" ON voting_results FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM resolutions r
      JOIN meetings m ON r.meeting_id = m.id
      JOIN profiles p ON m.created_by = p.id
      WHERE r.id = voting_results.resolution_id
        AND p.id = auth.uid()
        AND p.role = 'dean'
    )
  );

-- UPDATE: only the Dean who created the resolution can update a result
DROP POLICY IF EXISTS "voting_results_update" ON voting_results;
CREATE POLICY "voting_results_update" ON voting_results FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM resolutions r
      JOIN meetings m ON r.meeting_id = m.id
      JOIN profiles p ON m.created_by = p.id
      WHERE r.id = voting_results.resolution_id
        AND p.id = auth.uid()
        AND p.role = 'dean'
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM resolutions r
      JOIN meetings m ON r.meeting_id = m.id
      JOIN profiles p ON m.created_by = p.id
      WHERE r.id = voting_results.resolution_id
        AND p.id = auth.uid()
        AND p.role = 'dean'
    )
  );
