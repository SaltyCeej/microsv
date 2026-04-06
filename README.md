# MicroSV

Sub-$250K angel SPV management — create deals, invite LPs, track signatures and wires, generate legal documents, and send email invites from one clean interface.

---

## Features

- **SPV dashboard** — create and manage multiple SPVs with target, committed, and wired totals at a glance
- **LP management** — add limited partners, track signing status and wire confirmation per LP
- **Document generation** — one-click NVCA-based Subscription Agreement, Side Letter, and Wire Instructions per LP
- **Email invites** — send branded wire-instruction emails to LPs via Resend
- **Magic link auth** — passwordless login, session refresh handled transparently in middleware
- **Row Level Security** — every DB row is scoped to the authenticated user at the Postgres level
- **Optimistic UI** — TanStack Query v5 with instant optimistic updates on all mutations
- **Dark zinc UI** — mobile-friendly, no component library, Tailwind only

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript strict) |
| Database / Auth | Supabase (PostgreSQL + RLS + Magic Link) |
| Data Fetching | TanStack Query v5 |
| Email | Resend |
| Styling | Tailwind CSS |
| Deployment | Vercel |

---

## Project Structure

```
microsv/
├── app/
│   ├── api/
│   │   ├── docs/generate/      # Generate + upload doc, return signed URL
│   │   ├── email/invite/       # Send LP invite via Resend
│   │   ├── lps/[id]/           # Delete LP
│   │   │   ├── toggle-signed/  # Toggle LP signed status
│   │   │   └── toggle-wired/   # Toggle LP wired status
│   │   └── spvs/               # List / create SPVs
│   │       └── [id]/           # Get / update / delete SPV
│   │           └── lps/        # List / add LPs
│   ├── auth/callback/          # Supabase OAuth callback + user provisioning
│   ├── login/                  # Magic link login page
│   ├── layout.tsx
│   └── page.tsx                # Dashboard shell (server → client handoff)
├── components/
│   ├── Dashboard.tsx           # Main SPV list + search + filters
│   ├── SPVDetail.tsx           # LP table, status toggles, doc/email actions
│   └── modals/
│       ├── AddLPModal.tsx
│       ├── CreateModal.tsx     # Create new SPV
│       └── DocModal.tsx        # View / download generated documents
├── lib/
│   ├── api.ts                  # Typed fetch wrappers for every route
│   ├── documents.ts            # NVCA document generators (subscription, sideletter, wire)
│   ├── supabase/
│   │   ├── client.ts           # Browser client
│   │   └── server.ts           # Server client + service role client
│   └── types.ts                # Shared TypeScript types
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── proxy.ts                    # Next.js middleware — session refresh + auth guard
├── vercel.json
└── .env.example
```

---

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/saltyceej/microsv.git
cd microsv
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in values (see Environment Variables below)

# 3. Run database migration
# Paste supabase/migrations/001_initial_schema.sql into Supabase SQL Editor and run it

# 4. Create storage bucket
# Supabase → Storage → New bucket → name: "documents" → Private

# 5. Start dev server
npm run dev
# → http://localhost:3000
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in all values:

| Variable | Where to find it | Notes |
|----------|-----------------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Public, safe for browser |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | Public, safe for browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API | **Server-only — never expose to browser** |
| `RESEND_API_KEY` | [resend.com](https://resend.com) → API Keys | Server-only |
| `RESEND_FROM_EMAIL` | Your verified Resend sending address | e.g. `hi@yourdomain.com` — falls back to Resend test domain if unset |
| `NEXT_PUBLIC_APP_URL` | Your deployment URL | e.g. `https://microsv.vercel.app` |

---

## Database Schema

The migration at `supabase/migrations/001_initial_schema.sql` creates:

```
users          (id, email, name, entity_name)
  └─ spvs      (id, user_id, name, company, state, round, series_label,
                target, committed, price_per_share, status, close_date,
                lead_name, lead_entity)
       └─ lps  (id, spv_id, name, email, amount, status, wired)
       └─ documents (id, spv_id, lp_id, type, storage_path)
```

RLS policies ensure users can only read and write their own rows. The `documents` table has a `UNIQUE(spv_id, lp_id, type)` constraint so re-generating a doc upserts in place.

---

## API Routes

All routes require an authenticated Supabase session. Unauthenticated requests return `401`.

| Method | Route | Body | Description |
|--------|-------|------|-------------|
| `GET` | `/api/spvs` | — | List SPVs with `lp_count`, `committed`, `wired_total` |
| `POST` | `/api/spvs` | `CreateSPVInput` | Create SPV |
| `GET` | `/api/spvs/[id]` | — | Get SPV + all LP rows |
| `PATCH` | `/api/spvs/[id]` | Partial SPV fields | Update SPV |
| `DELETE` | `/api/spvs/[id]` | — | Delete SPV + cascade |
| `GET` | `/api/spvs/[id]/lps` | — | List LPs for SPV |
| `POST` | `/api/spvs/[id]/lps` | `CreateLPInput` | Add LP, recalculate committed |
| `DELETE` | `/api/lps/[id]` | — | Delete LP, recalculate committed |
| `POST` | `/api/lps/[id]/toggle-signed` | — | Toggle signed; clears wired if unsigned |
| `POST` | `/api/lps/[id]/toggle-wired` | — | Toggle wired (LP must be signed first) |
| `POST` | `/api/docs/generate` | `GenerateDocInput` | Generate doc, upload to storage, return signed URL |
| `POST` | `/api/email/invite` | `{ lp_id }` | Email LP wire instructions |

---

## Document Types

MicroSV generates three documents per LP from the SPV and LP data:

| Type | Key | Description |
|------|-----|-------------|
| Subscription Agreement | `subscription` | Full NVCA-based subscription agreement |
| Side Letter | `sideletter` | MFN and pro-rata rights side letter |
| Wire Instructions | `wire` | Bank wire instructions with amount and reference |

Documents are stored in Supabase Storage at `{user_id}/{spv_id}/{lp_id}/{type}.txt` and served via 60-minute signed URLs.

---

## Deployment

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. SQL Editor → paste and run `supabase/migrations/001_initial_schema.sql`
3. Storage → New bucket → `documents` → **Private**
4. Authentication → URL Configuration:
   - Site URL: your Vercel URL (or `http://localhost:3000` for dev)
   - Redirect URLs: `https://your-app.vercel.app/auth/callback`

### 2. Vercel

1. Import repo at [vercel.com/new](https://vercel.com/new)
2. Add all five environment variables from `.env.example`
3. Deploy — Vercel auto-detects Next.js, no config needed beyond `vercel.json`

### 3. Resend

1. Create account at [resend.com](https://resend.com)
2. Add and verify your sending domain
3. Create an API key and set `RESEND_API_KEY`
4. Update the `from:` address in `app/api/email/invite/route.ts` to your verified domain

---

## Auth Flow

```
User enters email → POST /auth/v1/otp (Supabase)
  → Email with magic link → click
  → GET /auth/callback?code=...
  → Exchange code for session
  → Auto-provision users row if first login
  → Redirect to /
```

Session is refreshed on every request by the middleware in `proxy.ts` using `supabase.auth.getUser()` (validates JWT server-side, not just client-side cookie).

---

## Development Notes

- Route handler `params` must be awaited — this version of Next.js uses `Promise<{ id: string }>`
- `cookies()` from `next/headers` is async and must be awaited
- `SUPABASE_SERVICE_ROLE_KEY` is only imported in `lib/supabase/server.ts` and used only in server-only route handlers
- The `committed` field on `spvs` is always recalculated from signed LPs on any LP mutation — it is never trusted as a source of truth from the client
