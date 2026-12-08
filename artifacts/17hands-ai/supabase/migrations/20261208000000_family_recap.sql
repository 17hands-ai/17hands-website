-- Family recap (/blodgetts2026): notes left by visitors, and a private bucket for the recap's
-- content and photos. Run once in the Supabase SQL Editor after the bio-intake migration
-- (it reuses public.bio_intake_rate_hit for rate limiting). Safe to re-run.
--
-- Access model: row level security is on and no policies exist, so the anon and authenticated
-- roles can read and write nothing. Only the service key, held by the server, gets through.
-- Read notes in the Supabase Table Editor.

create table if not exists public.family_recap_notes (
  id          uuid primary key,
  created_at  timestamptz not null default now(),
  year        integer not null,
  name        text not null check (char_length(name) between 1 and 60),
  message     text not null check (char_length(message) between 1 and 1000)
);

alter table public.family_recap_notes enable row level security;
revoke all on table public.family_recap_notes from anon, authenticated;

-- Private bucket. No storage policies, so nothing is readable without the service key or a
-- short-lived signed URL the server issues after the passcode check.
--   content/2026.json   the recap text (see server/family/content.ts for the shape)
--   2026/photos/...     photos (JPEG/WebP, resized to ~2000px, location data stripped)
--   2026/music/...      optional background track
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-recap', 'family-recap', false, 15728640,
        array['application/json', 'image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4', 'audio/aac'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
