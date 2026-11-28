-- Family Savings — database schema
-- Paste this whole file into Supabase → SQL Editor → Run (once).

-- ───────────────────────── Profiles ─────────────────────────
-- One row per login. Created automatically when an auth user is created.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  email       text not null,
  is_admin    boolean not null default false,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ─────────────────────── Transactions ───────────────────────
-- kind = 'contribution' (money in, from a member)
--      | 'withdrawal'   (money out, with a purpose saying where it went)
create table public.transactions (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('contribution', 'withdrawal')),
  amount       numeric(14, 2) not null check (amount > 0),
  member_id    uuid references public.profiles (id) on delete restrict,
  note         text,
  occurred_on  date not null default current_date,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  constraint contribution_needs_member
    check (kind <> 'contribution' or member_id is not null),
  constraint withdrawal_needs_purpose
    check (kind <> 'withdrawal' or length(trim(coalesce(note, ''))) > 0)
);

create index transactions_occurred_on_idx on public.transactions (occurred_on desc, created_at desc);
create index transactions_member_idx on public.transactions (member_id);

-- ───────────────────────── Helpers ──────────────────────────
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin and active
  );
$$;

create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and active
  );
$$;

-- Create a profile whenever a login is created.
-- The very first account becomes the admin automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, is_admin)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    not exists (select 1 from public.profiles)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Never allow the last active admin to be demoted or deactivated.
create or replace function public.protect_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.is_admin and old.active and (not new.is_admin or not new.active) then
    if not exists (
      select 1 from public.profiles
      where is_admin and active and id <> old.id
    ) then
      raise exception 'There must always be at least one admin.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_last_admin
  before update on public.profiles
  for each row execute function public.protect_last_admin();

-- ──────────────────── Table privileges ──────────────────────
-- Newer Supabase projects don't grant table access automatically,
-- so grant exactly what the app needs. Row Level Security below
-- still decides which rows each person may touch.
grant usage on schema public to authenticated, service_role;
grant select on public.profiles to authenticated;
grant select, insert, delete on public.transactions to authenticated;
grant all on public.profiles, public.transactions to service_role;
grant execute on function public.is_admin(), public.is_active_member() to authenticated;

-- ─────────────────── Row Level Security ─────────────────────
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;

-- Every active member can see everyone and every transaction.
create policy "members can view profiles"
  on public.profiles for select to authenticated
  using (public.is_active_member());

create policy "members can view transactions"
  on public.transactions for select to authenticated
  using (public.is_active_member());

-- Members may only change their own display name.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "members can rename themselves"
  on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_active_member())
  with check (id = auth.uid());

-- Only admins can record or delete transactions.
create policy "admins can add transactions"
  on public.transactions for insert to authenticated
  with check (public.is_admin() and created_by = auth.uid());

create policy "admins can delete transactions"
  on public.transactions for delete to authenticated
  using (public.is_admin());

-- Account creation, admin role changes and deactivation happen on the
-- server with the secret key (after checking the caller is an admin).
