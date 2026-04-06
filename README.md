# MicroSV

MicroSV is a full-stack web application for managing sub-$250K angel SPVs (Special Purpose Vehicles). It lets syndicate leads create SPVs, invite LPs, track signatures and wire transfers, generate NVCA-based legal documents (Subscription Agreement, Side Letter, Wire Instructions), and send email invites — all from a clean, mobile-friendly dark UI.

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript strict mode)
- **Database & Auth**: Supabase (PostgreSQL, Row Level Security, magic link auth)
- **Data Fetching**: TanStack Query v5 (with optimistic updates)
- **Email**: Resend
- **Styling**: Tailwind CSS
- **Deployment**: Vercel

## Local Development

```bash
# 1. Clone and install
git clone https://github.com/saltyceej/microsv.git
cd microsv
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Fill in your Supabase URL, anon key, service role key, and Resend API key

# 3. Run the dev server
npm run dev
# Open http://localhost:3000
```

## Database Setup

1. Create a project at [supabase.com](https://supabase.com)
2. In the SQL Editor, run: `supabase/migrations/001_initial_schema.sql`
3. Go to **Storage** → **New bucket** → name it `documents`, set to **Private**
4. In **Authentication** → **URL Configuration**:
   - Site URL: `http://localhost:3000` (dev) or your Vercel URL (prod)
   - Redirect URLs: `http://localhost:3000/auth/callback`

## Deployment (Vercel)

1. Push this repo to GitHub
2. Import at [vercel.com/new](https://vercel.com/new)
3. Add environment variables (see `.env.example`)
4. Set `NEXT_PUBLIC_APP_URL` to your Vercel deployment URL
5. Update Supabase redirect URL to your Vercel URL
6. Deploy

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-only) |
| `RESEND_API_KEY` | Resend API key for email |
| `NEXT_PUBLIC_APP_URL` | App base URL |
