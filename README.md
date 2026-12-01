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
- [ ] **Phase 7 — Production:** Cloudflare Pages deployment, production migrations, RLS verification, Lighthouse audit, and data export/recovery docs.

## Offline & PWA Behavior

- **App-shell caching only:** Static assets (`js`, `css`, `html`, `icons`, `manifest.webmanifest`) are cached by the Workbox service worker. All `*.supabase.co` API calls use `NetworkOnly` so private learning data is never placed in a public Cache Storage bucket.
- **Local drafts & sync queue:** Unsaved Learning Notes and Doubts persist to IndexedDB (`learnflow-offline`). Offline writes receive a stable client-generated UUID and are synchronized with bounded exponential backoff and timestamp conflict detection (`updated_at`) when connectivity returns.
- **Safe updates:** New builds prompt via an explicit **Reload to Update** banner instead of disrupting active typing.
- **Platform PWA notes:**
  - **Android Chrome / Desktop Chromium:** Supports native install prompt (`Install app`) and standalone display mode.
  - **iOS Safari:** Requires manual installation via **Share → Add to Home Screen**. Safari may evict service worker caches after prolonged inactivity if the app is unused for several weeks, and background sync only runs while the app is open.
