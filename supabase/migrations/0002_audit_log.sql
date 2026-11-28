-- Audit trail: who did what, and when.
-- Paste into Supabase → SQL Editor → Run (once), after 0001_init.sql.

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  target_id   uuid references public.profiles (id) on delete set null,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index audit_log_created_at_idx on public.audit_log (created_at desc);

alter table public.audit_log enable row level security;

-- Everyone in the family can read the log.
grant select on public.audit_log to authenticated;
create policy "members can view audit log"
  on public.audit_log for select to authenticated
  using (public.is_active_member());

-- Only the server (secret key) writes entries. There are no insert, update
-- or delete policies for signed-in users, so nobody can edit or erase
-- history from the app — not even admins.
grant all on public.audit_log to service_role;
grant usage, select on sequence public.audit_log_id_seq to service_role;
