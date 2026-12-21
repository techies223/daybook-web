-- Run in your private Supabase project ONLY after creating the one intended
-- user in Authentication > Users; replace the placeholder with their UUID.
-- Leaving the placeholder unchanged fails closed.
begin;
create table public.daybook_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload)='object'),
  version bigint not null default 0 check(version >= 0),
  updated_at timestamptz not null default now()
);
alter table public.daybook_state enable row level security;
alter table public.daybook_state force row level security;
revoke all on public.daybook_state from anon,public,authenticated;
grant select,insert,update on public.daybook_state to authenticated;
create policy owner_select on public.daybook_state for select to authenticated
  using (auth.uid()=user_id and auth.uid()='00000000-0000-0000-0000-000000000000'::uuid);
create policy owner_insert on public.daybook_state for insert to authenticated
  with check (auth.uid()=user_id and auth.uid()='00000000-0000-0000-0000-000000000000'::uuid and version=0);
create policy owner_update on public.daybook_state for update to authenticated
  using (auth.uid()=user_id and auth.uid()='00000000-0000-0000-0000-000000000000'::uuid)
  with check (auth.uid()=user_id and auth.uid()='00000000-0000-0000-0000-000000000000'::uuid);
commit;
