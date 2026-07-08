# MicroSV — Developer Reference

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js (App Router, TypeScript strict) |
| Database / Auth | Supabase (PostgreSQL + RLS + Auth) |
| Server-side client | @supabase/ssr `createServerClient` |
| Browser client | @supabase/ssr `createBrowserClient` |
| Data fetching | TanStack Query v5 |
| Email | Resend |
| Styling | Tailwind CSS (no UI component library) |
| Deployment | Vercel |

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (from Project Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key — safe for the browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key — **server-only, never exposed to browser** |
| `RESEND_API_KEY` | Resend API key for transactional email |
| `RESEND_FROM_EMAIL` | Verified Resend sender address. Falls back to Resend test domain if unset (dev only). |
| `NEXT_PUBLIC_APP_URL` | Full origin URL (e.g. `https://microsv.vercel.app`). Used for auth redirect URLs. |
| `SPV_BANK_NAME` | Bank name for wire instructions — **server-only** |
| `SPV_BANK_ADDRESS` | Bank address for wire instructions — **server-only** |
| `SPV_BANK_ACCOUNT_NUMBER` | SPV bank account number — **server-only** |
| `SPV_BANK_ROUTING_NUMBER` | ABA routing number — **server-only** |
| `SPV_BANK_SWIFT` | SWIFT code for international wires — **server-only** |

If a bank variable is unset, generated wire documents fall back to `[INSERT ...]` placeholders. The in-app DocModal preview always shows placeholders (drafts only); real bank details are injected only in server-generated documents and invite emails.

---

## Database Schema

### `users`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | = `auth.uid()` |
| email | text UNIQUE NOT NULL | |
| name | text NOT NULL | |
| entity_name | text NOT NULL | Default: `'MicroSV GP LLC'` |
| created_at | timestamptz | |

### `spvs`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| user_id | uuid FK → users.id | CASCADE delete |
| name | text NOT NULL | |
| company | text NOT NULL | |
| state | text NOT NULL | Default: `'Delaware'` |
| round | text NOT NULL | |
| series_label | text NOT NULL | |
| target | integer NOT NULL | dollars |
| committed | integer NOT NULL | Default 0; recalculated from signed LPs |
| price_per_share | numeric(10,4) NOT NULL | |
| status | text NOT NULL | `'draft'` \| `'open'` \| `'closed'` |
| close_date | date NOT NULL | |
| lead_name | text NOT NULL | |
| lead_entity | text NOT NULL | |
| created_at | timestamptz | |

### `lps`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| spv_id | uuid FK → spvs.id | CASCADE delete |
| name | text NOT NULL | |
| email | text NOT NULL | |
| amount | integer NOT NULL | dollars |
| status | text NOT NULL | `'pending'` \| `'signed'` |
| wired | boolean NOT NULL | Default false |
| created_at | timestamptz | |

### `documents`
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| spv_id | uuid FK → spvs.id | CASCADE delete |
| lp_id | uuid FK → lps.id | CASCADE delete |
| type | text NOT NULL | `'subscription'` \| `'sideletter'` \| `'wire'` |
| storage_path | text NOT NULL | path in Supabase Storage |
| generated_at | timestamptz | |

### Relationships
- One user → many SPVs
- One SPV → many LPs
- One SPV + one LP → many documents

### Storage
- Bucket: `documents` (private, authenticated)
- Path convention: `{user_id}/{spv_id}/{lp_id}/{doc_type}.txt`

---

## API Route Patterns

All routes live under `app/api/`. All require authentication (server client checks session).

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/spvs` | List all SPVs for current user |
| POST | `/api/spvs` | Create SPV |
| GET | `/api/spvs/[id]` | Get SPV + LPs |
| PATCH | `/api/spvs/[id]` | Update SPV fields |
| DELETE | `/api/spvs/[id]` | Delete SPV |
| GET | `/api/spvs/[id]/lps` | List LPs for SPV |
| POST | `/api/spvs/[id]/lps` | Add LP to SPV |
| DELETE | `/api/lps/[id]` | Delete LP |
| POST | `/api/lps/[id]/toggle-signed` | Toggle LP signed status |
| POST | `/api/lps/[id]/toggle-wired` | Toggle LP wired status |
| POST | `/api/docs/generate` | Generate doc, store in storage, return signed URL |
| POST | `/api/email/invite` | Send invite email to LP via Resend |

---

## Coding Conventions

- **TypeScript strict mode** — no `any` types
- **Server components by default** — only add `"use client"` when the component uses browser APIs, event handlers, or hooks
- **Supabase server client** (`lib/supabase/server.ts`) for all API routes and server components
- **Supabase browser client** (`lib/supabase/client.ts`) only in client components
- **`SUPABASE_SERVICE_ROLE_KEY`** is never imported in files that could be bundled for the browser
- **TanStack Query v5** syntax: `useQuery({ queryKey, queryFn })`, `useMutation({ mutationFn, onSuccess })`
- **No UI libraries** — Tailwind only, dark zinc aesthetic preserved from original MicroSV.jsx
- All shared types are defined in `lib/types.ts`
- Document generation logic lives in `lib/documents.ts` (ported verbatim from MicroSV.jsx)
- Route handler `params` must be awaited (Promise-based API in this Next.js version)
- `cookies()` from `next/headers` is async and must be awaited

---

## Deployment

### 1. Supabase
1. Create a new project at [supabase.com](https://supabase.com)
2. In the SQL Editor, run the contents of `supabase/migrations/001_initial_schema.sql`
3. Go to Storage → New bucket → name it `documents`, set to **private**
4. Copy Project URL and API keys from Project Settings → API

### 2. Vercel
1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new)
2. Add all environment variables from `.env.example`
3. Set `NEXT_PUBLIC_APP_URL` to your Vercel deployment URL (e.g. `https://microsv.vercel.app`)
4. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`
5. Deploy — Vercel auto-detects Next.js

### 3. Auth Redirect URL
In Supabase → Authentication → URL Configuration:
- Site URL: `https://your-vercel-url.vercel.app`
- Redirect URLs: `https://your-vercel-url.vercel.app/auth/callback`
