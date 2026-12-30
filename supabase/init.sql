-- MakanSplit Database Schema (Idempotent & Safe to Re-run in Supabase SQL Editor)
-- Fixes previous ordering, duplicate user_id column, missing grants, and RLS policies.

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text unique not null,
  phone text default '',
  bank_name text default 'Maybank',
  bank_account_label text default 'Savings',
  account_number text default '',
  duitnow_id text default '',
  avatar_url text,
  qr_image_url text,
  pdpa_consent_at timestamp with time zone,
  pdpa_consent_version text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.profiles add column if not exists bank_name text default 'Maybank';
alter table public.profiles add column if not exists bank_account_label text default 'Savings';
alter table public.profiles add column if not exists account_number text default '';
alter table public.profiles add column if not exists duitnow_id text default '';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists qr_image_url text;
alter table public.profiles add column if not exists pdpa_consent_at timestamp with time zone;
alter table public.profiles add column if not exists pdpa_consent_version text;
alter table public.profiles add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now());

-- 2. FRIENDS
create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text default '',
  email text,
  color text default 'bg-blue-600 text-white',
  is_host boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.friends add column if not exists color text default 'bg-blue-600 text-white';

-- 3. BILLS
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text,
  place text not null,
  loc text not null default 'Malaysia',
  receiptNo text not null,
  date_label text default 'Today · Dining',
  items jsonb not null default '[]'::jsonb,
  tax jsonb not null default '{"sstEnabled": true, "sstRate": 0.06, "serviceEnabled": true, "serviceRate": 0.10}'::jsonb,
  paid_friend_ids jsonb not null default '[]'::jsonb,
  rounding numeric(10,2) default 0,
  share_token text unique default encode(gen_random_bytes(16), 'hex'),
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.bills add column if not exists slug text;
alter table public.bills add column if not exists date_label text default 'Today · Dining';
alter table public.bills add column if not exists paid_friend_ids jsonb not null default '[]'::jsonb;
alter table public.bills add column if not exists rounding numeric(10,2) default 0;
alter table public.bills add column if not exists share_token text;
alter table public.bills add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now());

-- Drop overly restrictive global unique constraint on receiptNo if present so different users can have REC-001
alter table public.bills drop constraint if exists bills_receiptno_key;

-- 4. GRANTS (authenticated users get table access guarded by RLS below)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.friends to authenticated;
grant select, insert, update, delete on public.bills to authenticated;

-- 5. ENABLE ROW LEVEL SECURITY
alter table public.profiles enable row level security;
alter table public.friends enable row level security;
alter table public.bills enable row level security;

-- 6. STRICT RLS POLICIES
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = id);

drop policy if exists "friends_all_own" on public.friends;
create policy "friends_all_own" on public.friends
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "bills_all_own" on public.bills;
create policy "bills_all_own" on public.bills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. INDEXES FOR FAST LOOKUPS
create index if not exists idx_friends_user_id on public.friends(user_id);
create index if not exists idx_bills_user_id on public.bills(user_id);
create index if not exists idx_bills_created_at on public.bills(created_at desc);

-- 8. REALTIME (optional, safe)
do $$
begin
  alter publication supabase_realtime add table public.bills;
exception when duplicate_object then
  null;
end $$;
