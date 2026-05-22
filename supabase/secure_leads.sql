-- Run this in Supabase SQL Editor after setting SUPABASE_SERVICE_ROLE_KEY
-- in your local/server environment. The goal is:
-- 1. keep public dashboard reads working
-- 2. block direct browser inserts/updates/deletes
-- 3. force lead creation through the protected server endpoint

alter table public.leads enable row level security;

revoke insert, update, delete on table public.leads from anon, authenticated;
grant select on table public.leads to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'leads'
      and policyname = 'Public read leads'
  ) then
    create policy "Public read leads"
      on public.leads
      for select
      using (true);
  end if;
end
$$;
