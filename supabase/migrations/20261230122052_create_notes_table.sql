/*
# Create notes table for browser-published study notes

1. New Tables
- `notes`: cybersecurity study notes written through the in-browser editor.
  - `id` (uuid, primary key, auto-generated)
  - `slug` (text, unique, required): URL identifier used by the note pages (e.g. `idor-hunting-checklist`)
  - `title` (text, required): note headline
  - `description` (text, required): one-line summary shown on the notes index
  - `body` (text, required): full markdown content of the note
  - `tags` (text[], default empty): topic tags shown as chips
  - `difficulty` (text, required, default 'intermediate'): one of beginner / intermediate / advanced
  - `published` (boolean, default true): whether the note is visible on the site
  - `created_at` (timestamp, default now): when the note was written

2. Security
- Enable Row Level Security on `notes`.
- Grant SELECT to `anon` and `authenticated`: notes are intentionally public portfolio content.
- Grant read-only access to `anon` and `authenticated`. Note submissions are reviewed
  through the GitHub App worker; browser clients must never write directly to this table.

3. Notes
- `slug` has a unique constraint so each note gets exactly one page and re-publishing
  the same slug updates the existing note instead of duplicating it.
- A lowercase-slug check keeps URLs clean and consistent.
*/

CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug = lower(slug) AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text NOT NULL,
  description text NOT NULL,
  body text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  difficulty text NOT NULL DEFAULT 'intermediate' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON notes TO anon, authenticated;

DROP POLICY IF EXISTS "notes_select" ON notes;
CREATE POLICY "notes_select"
ON notes FOR SELECT
TO anon, authenticated
USING (published = true);

