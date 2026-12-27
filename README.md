# Republic of Xyqelth — Full-Stack Digital Republic

**One Republic. One Identity.**

The original standalone HTML/CSS/JS application has been converted into a complete,
production-ready **Next.js (App Router) + TypeScript + Tailwind + Supabase PostgreSQL**
web application — with the existing visual identity, national map, and every feature
**preserved exactly**, and every feature now backed by a real database.

```
Next.js 15 (App Router) · TypeScript · Tailwind (preflight off — original CSS is law)
Supabase PostgreSQL + Auth + Realtime · Server Actions · lucide-react
html-to-image (Citizen ID PNG) · Web Share API · clipboard fallback · DiceBear avatars
```

---

## 1. What was preserved (do not regress)

| Preserved | How |
| --- | --- |
| National Crest | `public/crest.svg` — extracted byte-for-byte from the original |
| Monochrome design system | `app/globals.css` — original stylesheet carried over verbatim |
| Typography | Original embedded **Inter variable font** extracted to `public/fonts/inter.woff2` |
| Glass header / 5-item dock / footer / welcome screen | `components/layout/*` |
| **National Map** | `data/national-map.ts` + `components/map/NationalMap.tsx` — same hand-drawn SVG, all 7 divisions (VAELORIA, QUENMAR, AURETH C.T., YSERIN, THALVENNE, ONDRISKA, NOVARTH), all **18 cities** with dossiers, river, lake, peaks, waves, compass, scale bar, grid, minimap, fullscreen overlay |
| Sharp vector zoom | The overlay **resizes the SVG canvas** instead of CSS-scaling it — vectors re-render crisp at every zoom level (zoom buttons, wheel, pinch, drag-pan, double-click, reset, ESC) |
| Tap-vs-drag | City dossiers open only when the gesture moved ≤ 8px — panning never opens a dossier |
| City dossiers / lore | Founded year, districts, landmarks, notes — untouched |
| Citizen ID card, toasts, modals | Same markup classes and visual behaviour |

The map is **static national geography in a local data module** (`data/`) —
no external map API, no database dependency; it renders even with Supabase offline.

## 2. Routes

| Route | Page |
| --- | --- |
| `/` | Home — hero, live statistics, leadership, latest announcement, national activity |
| `/citizens` | Citizens directory — search + role filters + server-side pagination |
| `/map` | National Atlas |
| `/government` | Supreme Authority · National Leadership · Cabinet Ministries · FIND A CITIZEN |
| `/elections` | Live elections, candidacies, one-citizen-one-vote ballots, results |
| `/profile` | Citizen profile, digital ID, PNG export, share, sign out, Control Room card |
| `/notices` | National Notices (the bell opens this page — never a dropdown) |
| `/join` | Take Citizenship — register / login (Supabase Auth) |
| `/control-room` | Restricted administration (see §5) |

API: `GET /api/unread-count` · `GET /api/citizens-search?q=` · `POST /api/setup/founder` (one-time, secret token).

## 3. Connecting Supabase (the credentials you will provide later)

### The fast path — ONE SQL file (recommended, owner's project)

1. **Credentials already set**: `.env.local` holds the owner-provided project
   URL and publishable key (`NEXT_PUBLIC_SUPABASE_URL` /
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
2. **Paste ONE file** in the Supabase SQL editor
   (Dashboard → SQL Editor → New query → paste everything → RUN):

   ```
   supabase/ALL-IN-ONE.sql
   ```

   It creates all 9 tables, every RLS policy, every security-definer
   function, the registration trigger, realtime, the founding ministries
   and the backfill — and it is idempotent (re-running is safe). It has
   been verified end-to-end on a real Postgres instance (20/20 checks:
   admin auto-Founder, unique usernames, one-vote-per-election, secret
   ballots, admin-only deletes, email column sealed from API callers).
3. **Create the administration account** (Dashboard → Authentication →
   Users → Add user → Create user):

   ```
   email:    Xyqelth@gmail.com
   password: (whatever the owner chooses — Supabase stores it only as an
              encrypted hash; it is never visible to anyone, including us)
   Auto Confirm User: ON
   ```

   The database trigger seats this account as the **Founder** the moment it
   exists, and the Control Room opens for this account alone.
4. `npm install && npm run dev` → open <http://localhost:3000>.

### The original migration path (equivalent, in order)

```
supabase/migrations/0001_schema.sql      — tables, sequence, indexes
supabase/migrations/0002_rls.sql         — RLS policies + column grants
supabase/migrations/0003_functions.sql   — registration trigger, admin functions
supabase/migrations/0004_elections.sql   — voting, nominations, completion
supabase/migrations/0005_realtime.sql    — realtime publications
supabase/migrations/0006_migration.sql   — historical-record import
supabase/seed.sql                        — (optional) the five founding ministries
```

5. **Auth settings** (Dashboard → Authentication → Providers/URLs):
   - Add your app URL to *Site URL* / redirect list.
   - For instant logins after signup, turn **off** *Confirm email*
     (or keep it on — the app handles the verification flow either way).
6. **Fill `.env.local`** (copy `.env.example`):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   SUPABASE_SERVICE_ROLE_KEY=<service role key>   # server-only, never exposed
   FOUNDER_SETUP_TOKEN=<any long random secret>
   ```

5. `npm install && npm run dev` → open <http://localhost:3000>.
   Until step 4 is done, every data-driven section shows a clear **setup state** —
   the app never pretends a live database is connected, and the map always works.

### 3.0 Control Room access mode (temporary open, per the owner's request)

`CONTROL_ROOM_ACCESS_MODE` in `.env.example` controls the chamber:

- `open` (**current default**) — everyone can walk through the Control Room for
  the preview phase. Even so, no data can be changed without real
  Founder/Administrator authority in Supabase: every admin action runs through
  database functions that refuse non-administrators.
- `restricted` — normal constitutional security: guests and ordinary citizens
  see **ACCESS RESTRICTED**; the room opens only for authorised administration.

When the owner calls for restriction, set `CONTROL_ROOM_ACCESS_MODE=restricted`
in `.env.local` (or flip the default in `lib/access.ts`) and restart.

### 3.1 The Founder (one-time constitutional setup)

The Founder is the permanent supreme authority. Nobody can appoint themselves;
the identity is assigned through a protected procedure:

1. Register your account at `/join` — note your **citizen number** (e.g. `1`).
2. With `FOUNDER_SETUP_TOKEN` set, run:

   ```bash
   curl -X POST http://localhost:3000/api/setup/founder \
     -H "content-type: application/json" \
     -H "x-setup-token: <FOUNDER_SETUP_TOKEN>" \
     -d '{"citizenNumber": 1}'
   ```

The database refuses if a Founder already exists. The Founder cannot be removed,
demoted, suspended or replaced by anyone — enforced in `setup_founder`,
`set_citizen_active`, `set_title_badge` and the RLS policies (server-side, always).

## 4. Security model (summary)

- **RLS everywhere**; the `citizens.email` column is not even granted to clients —
  an owner reads it back only through `get_own_citizen()`.
- `citizens.role` / `citizen_number` / `auth_user_id` have **no UPDATE grant**:
  users can never change their own role or number, even with crafted requests.
- Passwords live only in Supabase Auth. Registration creates the citizens row via a
  trigger on `auth.users` (invalid/duplicate usernames abort the signup; retries are idempotent).
- Citizen numbers come from a PostgreSQL sequence — `1, 2, 3…`, never zero-padded,
  never reused (even after suspension).
- Voting, nominations, appointments, ministries, announcements, elections and admin
  grants all go through **security-definer functions** that re-check authority in the
  database. `cast_vote` is atomic — `UNIQUE(election_id, citizen_id)` makes double
  voting impossible from any number of tabs or requests.
- Election completion: ties raise `TIED_RESULT` explicitly — never a random winner;
  completion updates `leadership_history`, the office holder and publishes the result.
- **Realtime** on announcements, votes, elections, ministries, leadership and activity;
  subscriptions are narrow and cleaned up on unmount.

## 5. Control Room

Visible from Profile for everyone; access decided on the server:

- **Guest / normal citizen** → `ACCESS RESTRICTED — This chamber is reserved for authorised administration.`
- **Administrator** (granted only by the Founder) → ministries, elections, announcements, citizen management.
- **Founder** → everything above **plus** leadership appointments (President / Prime Minister), administrator grants/revocation and full citizen control.

## 6. Migration from the original demo

1. Open the original standalone app, press F12, and run
   `scripts/export-xyqelth-localstorage.js` in the console.
2. In the Control Room → **DATA MIGRATION**, paste the JSON, review, and import.
3. Ministries / announcements / concluded elections are imported (duplicates skipped).
   Demo accounts are **never** converted into real citizens — they register through `/join`
   like everyone else — and synthetic vote counts are never imported. Supabase becomes
   the single source of truth.

## 7. Commands

```bash
npm install
npm run dev        # develop at http://localhost:3000
npm run build      # production build
npm start          # run the production build
npm run typecheck  # strict TypeScript check
```

## 8. Layout & responsiveness

The preserved responsive system covers 320 / 360 / 375 / 390 / 430 / 768 / 1024 / 1440 px:
no horizontal overflow, floating header and dock never overlap content, five-item dock
(Home · Map · Government · Elections · Profile) and a single header with the national
branding and the notification bell.
