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
- `POST /api/family/note`: stores `{ name, message }` in `family_recap_notes` (no IP kept; an email only when the visitor asks for a card, see below),
  5 per hour per address, optional email notification.
- Code: `server/family/`, `api/family/`. Tests: `pnpm test`.

## Tree and ornaments

After unlocking, `tree.js` paints the tree, then ornaments hang on it:

- Painted decorations in `public/blodgetts2026/assets/ornaments/` were generated with Higgsfield (GPT Image 2.6, transparent PNG, saved as WebP). They hold nothing personal, so they live in the repo.
- Photo ornaments use the painted frames `frame.webp` (each person) and `frame-family.webp` (the `cover` photo). Each one opens that person's story or the family's (`together`). People are placed in the order of `people` in the content file.
- Until `content/2026.json` is uploaded, placeholder faces hang in the photo spots and open a "coming soon" note.

## One-time setup

The recap uses its own Supabase project, separate from bio-intake, so family and client data never share a database or keys.

1. In the family Supabase project's SQL Editor, run `supabase/migrations/20261208000000_family_recap.sql`.
2. Vercel → Project → Settings → Environment Variables (Production and Preview):
   - `FAMILY_SUPABASE_URL`, `FAMILY_SUPABASE_SERVICE_ROLE_KEY`: from the family project's Settings → API (the `service_role` key, not `anon`).
   - `FAMILY_PASSCODE`: the code printed on the card. Two or three words are best.
   - `FAMILY_SIGNING_SECRET`: 32+ random characters (`openssl rand -base64 36`).
   - Optional `FAMILY_NOTIFY_EMAIL`: where note emails go (uses the existing Resend sender).
3. Redeploy.

A free Supabase project pauses after about a week without visits; restore it from the dashboard if the page stops opening.

## Adding content

Upload to the `family-recap` bucket in the family project (Supabase → Storage):

- `content/2026.json`: copy `content-template.json` and fill it in.
- `2026/photos/*.jpg`: about 2000px on the long edge. Strip location (GPS) data before uploading.
- `2026/music/*.mp3`: only a track you have the right to share (public domain or licensed).

Until `content/2026.json` exists the unlocked page shows "check back soon". Read notes in the
Table Editor under `family_recap_notes`.

## Content without an upload (current setup)

The ornament photos are committed, publicly, under `public/blodgetts2026/assets/ornaments/photos/`
with neutral names (`ornament-1.webp` … `ornament-5.webp` for people in tree order, `ornament-6.webp`
for the family). Names and stories are not in the repo: they live in the **`FAMILY_CONTENT_JSON`**
Vercel environment variable (sensitive, Production + Preview), same shape as `content-template.json`,
with photo paths like `/blodgetts2026/assets/ornaments/photos/ornament-1.webp`. It is only served
after the passcode. When set, it wins over `content/2026.json` in the bucket. Changing it needs a
redeploy.

## Local preview

`pnpm dev`, open `/blodgetts2026/index.html`, passcode `dev`. Without Supabase keys in `.env` it shows sample content.

## Visit statistics

`stats.js` sends anonymous counts to the site's Umami account (no cookies). Umami's own script is not loaded:
the CSP in `vercel.json` only allows our scripts, plus requests to `gateway.umami.is`. Only the live site counts;
dev and previews send nothing. Names, the passcode and note text are never sent.

In Umami, filter by the path `/blodgetts2026`. Events:

| Event | When | Detail |
|---|---|---|
| (page view) | The page opens | |
| `recap-open` | The recap is shown, once per visit | `how`: `code` or `returning` |
| `card-open` | An ornament or the gift box is opened | `card`: `family`, `person-1`... (order of `people`), `gift` |
| `note-open` | A "leave a note" button is clicked | `from`: `top-button`, `tree`, `gift` |
| `note-start` | The visitor begins filling in the form | |
| `note-sent` | A note was stored | `type`: `note` or `card-request` |
| `button-click` | Any other button or link is clicked | `button`: a fixed name from the `BUTTONS` list in `stats.js` |

## Interactive card requests

A gift box under the tree, and a P.S. on the note thank-you, open a "Santa's taking orders" popup.
Visitors can book a call (cal.com/17hands) or tick "I'd like an interactive card" on the note form,
which asks for a reply email (required; "Only used to reply to your request. Never shared.") and makes the
note optional. A request is stored as an ordinary note whose message starts with
`🎁 Interactive card request. Reply to: <email>`, and its notification email gets a 🎁 subject.
Delete requests you don't follow up on.
