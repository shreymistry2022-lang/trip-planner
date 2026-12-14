# Trip Planner — All-in-One Travel Management

Your all-in-one space to plan trips, manage travel budgets, organize bookings, track expenses, coordinate with family and friends, and remember every adventure.

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **UI & Visualization**: Custom component system, Lucide React icons, Recharts
- **Validation**: Zod + React Hook Form
- **Backend & Database**: Supabase (PostgreSQL, Auth, Private Storage, Row Level Security)
- **Testing**: Vitest (automated financial calculation & edge-case tests)

## Architecture

- `src/app/` — App Router pages:
  - Public & Auth: `/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`
  - Onboarding: `/onboarding` (6-step setup with optional clearly-labelled Demo Trip)
  - Authenticated App (`src/app/(app)/`): `/dashboard`, `/trips`, `/trips/[id]`, `/calendar`, `/budgets`, `/bookings`, `/itineraries`, `/packing`, `/checklists`, `/goals`, `/reports`, `/past-trips`, `/documents`, `/currency`, `/settings`
  - API Routes: `/api/currency` (live exchange rate integration with manual fallback)
- `src/lib/finance.ts` — Centralized, decimal-safe financial calculation engine (monthly budgets, trip budgets, partial payments, equal/custom/percentage/weighted splits, group settlement minimization, currency conversion).
- `src/components/` — Modular UI primitives, app shell (responsive sidebar + mobile bottom nav + `Cmd/Ctrl+K` global search + notification popover), and feature modules.
- `supabase/migrations/` — Complete 27-table normalized PostgreSQL schema (`0001_initial_schema.sql`) and strict Row Level Security + private storage policies (`0002_rls_and_storage.sql`).

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install --legacy-peer-deps
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```
   Required variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Optional integrations:
   - `EXCHANGE_RATE_API_KEY` & `EXCHANGE_RATE_API_URL` — Enables live currency rates in `/currency`. When omitted, the converter operates in explicit manual rate mode.
   - `NEXT_PUBLIC_MAPBOX_TOKEN` — Optional map integration.
   - `RESEND_API_KEY` & `EMAIL_FROM` — Optional email reminder delivery.

3. **Run Supabase Migrations**:
   In your Supabase project SQL Editor (or via Supabase CLI `supabase db push`), run:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_storage.sql`

   This creates all 27 tables, triggers, indexes, RLS policies, and the private storage buckets (`trip-covers`, `travel-documents`, `avatars`).

4. **Start the development server**:
   ```bash
   npm run dev
   ```

5. **Run tests & production build**:
   ```bash
   npm test
   npm run build
   ```

## Production Deployment

Deploy to Vercel or any Node.js hosting platform:
1. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_APP_URL` in your hosting environment.
2. Add your production URL + `/auth/callback` to Supabase Auth Redirect URLs.
3. Run `npm run build` and `npm start`.
