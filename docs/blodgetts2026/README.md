# /blodgetts2026 family recap

Passcode-protected year-in-review, linked from the Christmas card QR code (`qr/`).

**This repository is public. Family text, photos and music never go in it.** They live in the
private Supabase bucket `family-recap` and reach the browser only after the passcode check, as
signed URLs that expire after 6 hours.

## How it works

- `artifacts/17hands-ai/public/blodgetts2026/`: page shell (lock screen, layout, snow, music player). No family content.
- `POST /api/family/unlock`: checks the passcode (case, spaces and punctuation ignored), rate limited
  (10 tries per address and 300 overall per 15 min), sets a 90-day HttpOnly, Secure, SameSite=Strict cookie.
  Changing `FAMILY_PASSCODE` signs everyone out.
- `GET /api/family/content`: reads `content/2026.json` from the bucket and signs its media paths.
- `POST /api/family/note`: stores `{ name, message }` in `family_recap_notes` (no IP or email kept),
  5 per hour per address, optional email notification.
- Code: `server/family/`, `api/family/`. Tests: `pnpm test`.

## One-time setup

1. Supabase SQL Editor: run `supabase/migrations/20261208000000_family_recap.sql`.
2. Vercel → Project → Settings → Environment Variables (Production and Preview):
   - `FAMILY_PASSCODE`: the code printed on the card. Two or three words are best, e.g. "snowy pinecone".
   - `FAMILY_SIGNING_SECRET`: 32+ random characters (`openssl rand -base64 36`).
   - Optional `FAMILY_NOTIFY_EMAIL`: where note emails go (uses the existing Resend sender).
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are already set for bio-intake.
3. Redeploy.

## Adding content

Upload to the `family-recap` bucket (Supabase → Storage):

- `content/2026.json`: copy `content-template.json` and fill it in.
- `2026/photos/*.jpg`: about 2000px on the long edge. Strip location (GPS) data before uploading.
- `2026/music/*.mp3`: only a track you have the right to share (public domain or licensed).

Until `content/2026.json` exists the unlocked page shows "check back soon". Read notes in the
Table Editor under `family_recap_notes`.

## Local preview

`pnpm dev`, open `/blodgetts2026/index.html`, passcode `dev`. Without Supabase keys in `.env` it shows sample content.
