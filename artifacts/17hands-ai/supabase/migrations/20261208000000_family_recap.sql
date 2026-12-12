-- Family recap (/blodgetts2026): notes left by visitors, a rate limiter, and a private bucket for
-- the recap's content and photos. Runs in its own Supabase project, separate from bio-intake
-- (FAMILY_SUPABASE_URL). Run once in that project's SQL Editor. Safe to re-run.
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

-- Per-address rate limiting for passcode attempts and notes. Keys are keyed hashes, never raw IPs.
create table if not exists public.family_rate_limits (
  key           text not null,
  window_start  timestamptz not null,
  hits          integer not null default 1,
  primary key (key, window_start)
);

alter table public.family_rate_limits enable row level security;
revoke all on table public.family_rate_limits from anon, authenticated;

-- Counts one request against `p_key` in the current fixed window and returns the new total, in one
-- statement so concurrent requests cannot both read the same count. Clears rows older than a day.
create or replace function public.family_rate_hit(p_key text, p_window_seconds integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  delete from public.family_rate_limits where window_start < now() - interval '1 day';

  insert into public.family_rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  return v_hits;
end;
$$;

revoke execute on function public.family_rate_hit(text, integer) from public, anon, authenticated;
grant execute on function public.family_rate_hit(text, integer) to service_role;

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
