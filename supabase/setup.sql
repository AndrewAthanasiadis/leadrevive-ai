begin;
create table if not exists public.leadrevive_workspaces (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  leads jsonb not null default '[]'::jsonb check (jsonb_typeof(leads) = 'array'),
  follow_up_days integer not null default 7 check (follow_up_days between 1 and 365),
  revision integer not null default 0
);
alter table public.leadrevive_workspaces enable row level security;
revoke all on public.leadrevive_workspaces from public, anon, authenticated;
grant select,insert,update on public.leadrevive_workspaces to authenticated;
drop policy if exists workspace_owner on public.leadrevive_workspaces;
create policy workspace_owner on public.leadrevive_workspaces for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
