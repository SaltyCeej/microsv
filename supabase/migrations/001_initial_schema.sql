-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ── USERS ─────────────────────────────────────────────────────────────────────
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  entity_name text not null default 'MicroSV GP LLC',
  created_at timestamptz default now()
);

-- ── SPVS ──────────────────────────────────────────────────────────────────────
create table spvs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade not null,
  name text not null,
  company text not null,
  state text not null default 'Delaware',
  round text not null,
  series_label text not null,
  target integer not null,
  committed integer not null default 0,
  price_per_share numeric(10,4) not null,
  status text not null default 'draft' check (status in ('draft','open','closed')),
  close_date date not null,
  lead_name text not null,
  lead_entity text not null,
  created_at timestamptz default now()
);

-- ── LPS ───────────────────────────────────────────────────────────────────────
create table lps (
  id uuid primary key default gen_random_uuid(),
  spv_id uuid references spvs(id) on delete cascade not null,
  name text not null,
  email text not null,
  amount integer not null,
  status text not null default 'pending' check (status in ('pending','signed')),
  wired boolean not null default false,
  created_at timestamptz default now()
);

-- ── DOCUMENTS ─────────────────────────────────────────────────────────────────
create table documents (
  id uuid primary key default gen_random_uuid(),
  spv_id uuid references spvs(id) on delete cascade not null,
  lp_id uuid references lps(id) on delete cascade not null,
  type text not null check (type in ('subscription','sideletter','wire')),
  storage_path text not null,
  generated_at timestamptz default now(),
  unique (spv_id, lp_id, type)
);

-- ── ROW LEVEL SECURITY ────────────────────────────────────────────────────────
alter table users enable row level security;
alter table spvs enable row level security;
alter table lps enable row level security;
alter table documents enable row level security;

-- users: only own row
create policy "users_select_own" on users for select using (id = auth.uid());
create policy "users_insert_own" on users for insert with check (id = auth.uid());
create policy "users_update_own" on users for update using (id = auth.uid());

-- spvs: only own spvs
create policy "spvs_select_own" on spvs for select using (user_id = auth.uid());
create policy "spvs_insert_own" on spvs for insert with check (user_id = auth.uid());
create policy "spvs_update_own" on spvs for update using (user_id = auth.uid());
create policy "spvs_delete_own" on spvs for delete using (user_id = auth.uid());

-- lps: only lps belonging to own spvs
create policy "lps_select_own" on lps for select
  using (exists (select 1 from spvs where spvs.id = lps.spv_id and spvs.user_id = auth.uid()));
create policy "lps_insert_own" on lps for insert
  with check (exists (select 1 from spvs where spvs.id = lps.spv_id and spvs.user_id = auth.uid()));
create policy "lps_update_own" on lps for update
  using (exists (select 1 from spvs where spvs.id = lps.spv_id and spvs.user_id = auth.uid()));
create policy "lps_delete_own" on lps for delete
  using (exists (select 1 from spvs where spvs.id = lps.spv_id and spvs.user_id = auth.uid()));

-- documents: only documents belonging to own spvs
create policy "documents_select_own" on documents for select
  using (exists (select 1 from spvs where spvs.id = documents.spv_id and spvs.user_id = auth.uid()));
create policy "documents_insert_own" on documents for insert
  with check (exists (select 1 from spvs where spvs.id = documents.spv_id and spvs.user_id = auth.uid()));
-- UPDATE is required for upsert (INSERT...ON CONFLICT DO UPDATE) to work with RLS
create policy "documents_update_own" on documents for update
  using (exists (select 1 from spvs where spvs.id = documents.spv_id and spvs.user_id = auth.uid()));
create policy "documents_delete_own" on documents for delete
  using (exists (select 1 from spvs where spvs.id = documents.spv_id and spvs.user_id = auth.uid()));

-- ── STORAGE BUCKET ────────────────────────────────────────────────────────────
-- Run this in Supabase Storage UI or via CLI:
-- insert into storage.buckets (id, name, public) values ('documents', 'documents', false);
-- 
-- Storage RLS policies (apply after creating bucket):
-- create policy "storage_select_own" on storage.objects for select
--   using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
-- create policy "storage_insert_own" on storage.objects for insert
--   with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
