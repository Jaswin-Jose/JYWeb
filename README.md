# Jesus Youth · CET Campus

The campus unit website — gatherings, reflections, prayer requests, notices,
blogs, chat, core teams and alumni.

Built with **Next.js 16** (App Router, TypeScript, Tailwind v4) and **Supabase**
(Postgres, Auth, Storage, Realtime).

---

## What's on the site

| Section | Route | Who can post |
| --- | --- | --- |
| **Prayer Wall** | `/prayer-wall` | **Anyone** — no account, optionally anonymous. Others can tap "I prayed". |
| **Reflections** | `/reflections` | Admin. Detailed write-up after each gathering + optional photo gallery. |
| **Daily Prayers** | `/prayers` | Admin. Malayalam and English side by side; either alone is fine. |
| **Notice Board** | `/notices` | Admin. Poster-first, pinned items rise to the top, optional expiry date. |
| **Blogs** | `/blogs` | Members. Text, image, video or audio. Upvotes and threaded comments. |
| **Alumni** | `/alumni` | Admin. Former JYCET people and the ministries they serve in now (JY MEST etc.), searchable and filterable. |
| **Core Team** | `/core-team` | Admin. Current year plus every previous year. |
| **Chat** | `/chat` + floating dock | Members. One realtime room. |
| **Admin** | `/admin` | Admins only. |

Reading is open to everyone except the chat. Posting a prayer intention needs no
account; everything else does.

---

## Setup

### 1. Create the Supabase project

At [supabase.com](https://supabase.com), create a project and note the URL and
the **anon public** key from *Project Settings → API*.

### 2. Run the schema

Open *SQL Editor → New query*, paste all of **`supabase/schema.sql`**, and run
it. This creates every table, all row-level-security policies, the storage
bucket, and the triggers that keep upvote/comment counts correct.

Optionally also run **`supabase/seed.sql`** — it adds the traditional daily
prayers in Malayalam and English (Our Father, Hail Mary, Glory Be, morning and
night prayers…) plus a couple of placeholder rows so the pages aren't bare.

> Both files are idempotent — safe to re-run.

### 3. Point the app at it

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### 4. Run it

```bash
npm install
npm run dev
```

→ <http://localhost:3000>

### 5. Make yourself an admin

Everyone signs up as a `member`. Promote the first admin by hand — in the
Supabase SQL Editor, after you have signed up on the site:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

After that, admins can promote others from **Admin → Members**.

---

## Authentication

**Google is the only sign-in method.** There are no passwords, no confirmation
emails and no reset links — which also means none of Supabase's email rate
limits apply to signing in.

Set it up once:

1. **Google Cloud Console** → *APIs & Services → Credentials → OAuth client ID*
   → Web application. Under **Authorised redirect URIs** put your **Supabase**
   callback, not your own site:
   ```
   https://<project-ref>.supabase.co/auth/v1/callback
   ```
2. **Supabase** → *Authentication → Sign In / Providers → Google* → enable and
   paste the Client ID and Secret.
3. **Supabase** → *Authentication → URL Configuration*:
   - **Site URL**: `http://localhost:3000` while developing, your real domain
     once deployed
   - **Redirect URLs**: `http://localhost:3000/**` and `https://<domain>/**`

Profiles are created automatically by the `handle_new_user` trigger, which
picks up the name and avatar Google supplies.

---

## Deploying

Push to GitHub, import the repo at [vercel.com](https://vercel.com), add the
environment variables from `.env.example`, deploy.

> Vercel's Hobby plan **cannot connect to repos owned by a GitHub
> organisation**. Keep the repo under a personal account.

### After the first deploy — swap the localhost URLs

Only two of the three places need changing. Google's redirect URI points at
Supabase, not at this app, so it stays exactly as it was.

| Where | Setting | Change |
| --- | --- | --- |
| Supabase → Auth → URL Configuration | **Site URL** | → `https://<your-domain>` |
| Supabase → Auth → URL Configuration | **Redirect URLs** | add `https://<your-domain>/**` (keep the localhost entry for local work) |
| Google Cloud → Credentials | **Authorised redirect URIs** | **no change** — still the Supabase callback |

Optionally set `NEXT_PUBLIC_SITE_URL` in Vercel for canonical links; if you
leave it unset it is detected from Vercel's own environment.

### Going public

The site ships **unlisted**: anyone with the link sees everything, but search
engines are told to stay away and no sitemap is published. To go fully public,
set `NEXT_PUBLIC_SITE_VISIBILITY=public` in Vercel and redeploy.

That is obscurity, not security — it keeps the site out of Google, it does not
stop anyone holding the URL.

---

## The logo

The current mark is a **placeholder** — a cross with a flame, drawn inline in
[`src/components/logo.tsx`](src/components/logo.tsx).

To use the real one, drop it in `public/logo.svg` and replace the `<svg>` in
that file's `Logo` component with:

```tsx
<Image src="/logo.svg" alt="Jesus Youth CET" width={40} height={40} />
```

Nothing else needs touching — the header, footer, hero and login page all import
from there.

---

## Project layout

```
src/
  app/
    page.tsx              home
    prayer-wall/          public prayer requests
    reflections/          gathering reflections + [id] detail
    prayers/              daily prayers, Malayalam + English
    notices/              poster board
    blogs/                feed, [slug] detail, new composer
    alumni/  core-team/   people
    chat/                 full-page chat
    account/              profile + your posts
    admin/                all admin editors
    auth/callback/        OAuth + email confirmation exchange
  components/             UI, split by feature
  lib/
    supabase/             client, server, session helpers
    types.ts              hand-written mirror of the schema
    browser-stores.ts     theme + "I prayed" localStorage stores
  proxy.ts                session refresh + route guards
supabase/
  schema.sql              tables, RLS, storage, triggers
  seed.sql                daily prayers + starter rows
```

`src/lib/types.ts` is hand-written. If you change the schema, update it too, or
regenerate:

```bash
npx supabase gen types typescript --project-id <ref> > src/lib/types.ts
```

---

## Notes on the data model

- **Prayer requests** are the one table anonymous visitors may write to. Rows
  default to `approved` so an intention appears immediately; admins can hide or
  mark one answered from `/admin/prayer-wall`.
- **"I prayed"** goes through a `pray_for()` database function, so no one gets a
  blanket UPDATE on the table. Anonymous visitors are de-duplicated per browser
  via localStorage — a nudge, not a lock.
- **Upvote and comment counts** are cached columns kept in sync by triggers, so
  the feed never has to count rows.
- **Members cannot promote themselves.** The `profiles` update policy re-reads
  the stored role and requires it to stay unchanged.
- **Only one core team** can be flagged current, enforced by a partial unique
  index.
- **Uploads** all go to one public `jy-media` bucket, foldered by feature
  (`posters/`, `reflections/`, `blogs/`, `people/`, `avatars/`). Limit is 50 MB
  per file.

---

## Books

`/books` is a page-turning reader built from the PDFs in `Books/`.

**The PDFs are not committed** — 82 MB of scans at ~1.7 MB a page. Serving them
directly would mean a ~28 MB download before the first page appeared, and would
exhaust Supabase's 5 GB monthly egress in roughly 180 opens. Instead they are
rasterised once, at build time, into WebP pages that sit on the host's CDN:
**82 MB → 15 MB**, lazily loaded, no Supabase egress at all.

These books are laid out as a portrait cover followed by **landscape two-page
spreads**. The script splits every spread down the gutter so each flipbook page
is one real book page — otherwise a desktop spread would show four pages across
and a phone would be unreadable.

There are **two ways to add a book**, and the reader shows both together.

### 1. Upload from the admin area (no laptop needed)

**Admin → Books.** Pick a PDF, fill in the title, press Publish.

The conversion runs **in your own browser**: pdf.js renders each page to a
canvas, splits spreads, encodes WebP, and uploads only the finished ~200 KB
pages to Supabase Storage. The PDF itself is never uploaded.

That shape is deliberate. Rendering server-side would exceed Vercel's function
timeout on a 30-page book, and storing the raw PDF would mean every reader
downloaded ~28 MB and drained the 5 GB egress budget. Doing it client-side has
no timeout, costs no server compute, and lands ~5 MB per book — around 200
books before the 1 GB free tier matters.

Requires migration `supabase/migrations/002_books.sql` (run once).

### 2. Compile it into the site (what the first three books use)

```bash
brew install poppler webp
./scripts/build-books.sh
```

That writes `public/books/<slug>/page-NNN.webp` and regenerates
`src/lib/books-data.json` (slug, page count, aspect — machine facts only).
These images ship on the CDN and cost no Supabase storage or egress at all,
which is why the original three stay this way.

**Titles and descriptions live in `src/lib/books.ts`**, in the `BOOK_META` map.
The script never touches that file, so re-running it will not clobber your
wording. `BOOK_META` can also override the URL slug — `The Early word.pdf` is
published at `/books/the-early-world`, matching the cover rather than the
filename.

Both pipelines produce identical output: 1400 px wide WebP, spreads split,
~198 KB a page. Verified against the same PDF.

## Videos

Video blog posts take a **YouTube link** rather than a file upload. A 50 MB
upload would consume 5% of the free tier's 1 GB storage and stream against the
egress budget on every view; YouTube costs nothing and transcodes for slow
connections.

Upload as **Unlisted** — not in search, not on the channel, watchable by anyone
with the page. That matches how the rest of the site is shared.

Watch, `youtu.be`, Shorts and embed URLs are all accepted. The feed shows
YouTube's own thumbnail, and the player only loads once someone presses play, so
no visitor is tracked before choosing to watch.

## Verifying the schema locally

`supabase/_test_harness.sql` and `supabase/_test_rls.sql` are **local-only** —
never run them against your Supabase project. The harness stubs the pieces
Supabase provides (`auth.users`, the `storage` schema, the `anon` /
`authenticated` roles, the realtime publication) so the schema can be run
against a plain Postgres, and the second file asserts the security model
actually behaves: anonymous can post a prayer request but not a blog or a
notice, anonymous cannot read chat, a member cannot promote themselves or post
as someone else, the upvote/comment triggers count correctly, and `pray_for()`
bumps the counter while a direct UPDATE does not.

```bash
brew install postgresql@16
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"

initdb -D /tmp/jypg -U postgres
pg_ctl -D /tmp/jypg -o "-p 55432 -k /tmp" -l /tmp/jypg.log start
createdb -h /tmp -p 55432 -U postgres jy_test

psql -v ON_ERROR_STOP=1 -h /tmp -p 55432 -U postgres -d jy_test \
  -f supabase/_test_harness.sql \
  -f supabase/schema.sql \
  -f supabase/seed.sql \
  -f supabase/_test_rls.sql

pg_ctl -D /tmp/jypg stop -m fast && rm -rf /tmp/jypg
```

Exit code 0 with a run of `PASS` notices means the schema is sound. Worth
re-running whenever you change `schema.sql`.

## Scripts

```bash
npm run dev     # dev server
npm run build   # production build
npm start       # serve the build
npx tsc --noEmit          # typecheck
npx eslint src --ext .ts,.tsx   # lint
```

---

`_legacy/` holds the old single-page tribute site, kept for reference. Delete it
whenever you like.
