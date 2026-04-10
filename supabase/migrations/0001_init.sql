-- Professional Network Tracker — initial schema
-- Run this in the Supabase SQL editor on first setup.

create table if not exists public.contacts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  name              text not null,
  job               text,
  institution       text,
  location          text,
  job_tags          text[] not null default '{}',
  date_met          date,
  date_met_location text,
  notes             text,
  email             text,
  phone             text,
  instagram         text,
  website           text,
  relationship      text not null default 'met_once'
    check (relationship in ('friend', 'acquaintance', 'met_once')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists contacts_user_id_idx on public.contacts(user_id);

-- Keep updated_at fresh on every write.
create or replace function public.tg_contacts_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists contacts_touch_updated_at on public.contacts;
create trigger contacts_touch_updated_at
  before update on public.contacts
  for each row execute function public.tg_contacts_touch_updated_at();

-- Row-Level Security: a row is only visible to the user who owns it.
alter table public.contacts enable row level security;

drop policy if exists "contacts read own"   on public.contacts;
drop policy if exists "contacts insert own" on public.contacts;
drop policy if exists "contacts update own" on public.contacts;
drop policy if exists "contacts delete own" on public.contacts;

create policy "contacts read own"
  on public.contacts for select
  using (auth.uid() = user_id);

create policy "contacts insert own"
  on public.contacts for insert
  with check (auth.uid() = user_id);

create policy "contacts update own"
  on public.contacts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "contacts delete own"
  on public.contacts for delete
  using (auth.uid() = user_id);
