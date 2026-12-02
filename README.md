# LearnFlow — Personal Learning & Productivity Tracker

LearnFlow helps track what you study, what you actually learn, what concepts remain unclear, and what to revise next—built mobile-first, fast, private, and ₹0/month on free tiers.

## Architecture Overview

- **Frontend:** React + TypeScript + Vite (static build deployed to Cloudflare Pages)
- **Styling & UI:** Tailwind CSS v4 + accessible Radix UI primitives (shadcn/ui pattern) + Lucide icons
- **Routing:** Lazy-loaded routes via `react-router-dom`
- **Backend / Database (Phase 2+):** Supabase Auth + PostgreSQL with strict Row Level Security (RLS)
- **Offline & PWA (Phase 6):** IndexedDB local drafts + safe sync queue + Vite PWA

## Project Structure

```text
src/
├── app/            # App root, router, and providers
├── components/
│   ├── feedback/   # Loading fallbacks, page header, error/not-found states
│   ├── layout/     # Responsive AppShell, desktop Sidebar, mobile bottom nav, ThemeToggle
│   └── ui/         # Accessible UI primitives (Button, Badge, Dialog, DropdownMenu, Skeleton)
├── features/       # Feature modules (dashboard, study-sessions, learning-notes, doubts, revisions, analytics, schedule, settings)
├── hooks/          # Shared hooks (e.g., useTheme)
├── lib/            # Shared utilities
├── styles/         # Tailwind CSS & light/dark design tokens
├── types/          # Shared TypeScript interfaces
└── main.tsx
tests/
├── unit/           # Unit tests
└── components/     # Component & shell tests
```

## Local Development

1. Copy `.env.example` to `.env.local` (required starting in Phase 2 when Supabase is connected):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the dev server:
   ```bash
   pnpm dev
   ```

### Useful Scripts

- `pnpm build` — Type-check and create production bundle in `dist/`
- `pnpm test` — Run unit and component tests with Vitest
- `pnpm lint` — Run ESLint across the codebase
- `pnpm format:check` — Verify Prettier formatting

## Implementation Roadmap Checklist

- [x] **Phase 1 — Foundation:** Vite + React + TypeScript, Tailwind CSS + accessible UI primitives, lazy routing, light/dark/system theme support, responsive desktop/tablet/mobile shell, ESLint + Prettier, and Vitest foundation tests.
- [x] **Phase 2 — Supabase & Authentication:** Schema migrations, RLS policies, typed Supabase client, sign-up/sign-in/sign-out, and protected routes.
- [x] **Phase 3 — Dashboard & Schedule:** Editable daily timetable slots, today's planned blocks, session statuses, and summary queries.
- [x] **Phase 4 — Learning Journal & Doubts:** Full CRUD for study sessions, learning notes, and doubts with search, filters, and pagination.
- [x] **Phase 5 — Revision & Analytics:** Manual revision planner and Recharts study analytics.
- [x] **Phase 6 — Offline & PWA:** Web app manifest, service worker, IndexedDB drafts, and safe synchronization queue.
- [x] **Phase 7 — Production:** Cloudflare Pages deployment configuration & headers (`public/_headers`), JSON/CSV record export in Settings, RLS verification script, and production deployment/recovery guide.

## Phase 7 — Production Deployment Guide

### 1. Apply Database Migrations & Verify RLS in Supabase

1. Open your Supabase project dashboard → **SQL Editor**.
2. Run migrations in order if not already applied:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_session_target_and_resources.sql`
3. Verify Row Level Security (RLS) cross-user isolation by running `supabase/tests/rls_verification.sql` in the SQL Editor (executes inside a rolled-back transaction and raises an error if any cross-user leak is detected).
4. Keep **service_role** keys strictly server-side; only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` belong in frontend env variables.

### 2. Deploy to Cloudflare Workers via GitHub (`Workers & Pages`)

1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Import a repository** and select **`RaviKumawat21/learnora`** (`main` branch).
2. The repo includes [wrangler.jsonc](./wrangler.jsonc) configured for Static Assets with `"not_found_handling": "single-page-application"`.
3. Under **Build & Deploy settings**:
   - **Build command:** `pnpm build`
   - **Deploy command:** `npx wrangler deploy`
4. Open **Settings → Builds → Build variables and secrets** _(do **not** use Runtime Variables, because Vite reads `VITE_*` variables during `pnpm build`)_ and add:
   - `NODE_VERSION` = `22` (Plaintext)
   - `VITE_SUPABASE_URL` = `<your Supabase project URL>` (Plaintext — uncheck **Secret**)
   - `VITE_SUPABASE_ANON_KEY` = `<your Supabase anon/publishable key>` (Plaintext — uncheck **Secret**)
5. Trigger a fresh build/deploy. Cloudflare will publish the app over HTTPS with SPA routing and headers from `public/_headers`.

### 3. Configure Supabase Authentication URLs

Once your Cloudflare Pages domain (e.g., `https://learnora.pages.dev`) is live:

1. Open **Supabase Dashboard → Authentication → URL Configuration**.
2. Set **Site URL** to your production URL (`https://your-site.pages.dev`).
3. Add **Redirect URLs**:
   - `https://your-site.pages.dev/**`
   - `http://localhost:5173/**` (for local development)

### 4. Data Export & Recovery Instructions

- **User-initiated backup:** Open **Settings → Data Export & Backup** inside LearnFlow:
  - **Download JSON Backup** exports your `profile`, `schedule_slots`, `study_sessions`, `learning_notes`, `doubts`, and `revision_tasks` into `learnora-backup-YYYY-MM-DD.json`.
  - **Export Sessions CSV** exports your study session log into `learnora-study-sessions-YYYY-MM-DD.csv` (RFC 4180 escaped with spreadsheet formula-injection protection).
- **Offline draft recovery:** If connectivity drops while writing a note or doubt, unsaved edits remain stored in browser IndexedDB (`learnflow-offline`) and automatically sync once online (`updated_at` conflict detection avoids silent overwrites).
- **Database recovery:** Store periodic JSON backups safely; Supabase also maintains project backups per your Supabase plan, and schema migrations can be replayed cleanly from `supabase/migrations/`.

## Offline & PWA Behavior

- **App-shell caching only:** Static assets (`js`, `css`, `html`, `icons`, `manifest.webmanifest`) are cached by the Workbox service worker. All `*.supabase.co` API calls use `NetworkOnly` so private learning data is never placed in a public Cache Storage bucket.
- **Local drafts & sync queue:** Unsaved Learning Notes and Doubts persist to IndexedDB (`learnflow-offline`). Offline writes receive a stable client-generated UUID and are synchronized with bounded exponential backoff and timestamp conflict detection (`updated_at`) when connectivity returns.
- **Safe updates:** New builds prompt via an explicit **Reload to Update** banner instead of disrupting active typing.
- **Platform PWA notes:**
  - **Android Chrome / Desktop Chromium:** Supports native install prompt (`Install app`) and standalone display mode.
  - **iOS Safari:** Requires manual installation via **Share → Add to Home Screen**. Safari may evict service worker caches after prolonged inactivity if the app is unused for several weeks, and background sync only runs while the app is open.
