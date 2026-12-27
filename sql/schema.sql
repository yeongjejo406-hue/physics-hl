-- 물리 HL 앱 전용 표. 공부 데스크와 같은 Supabase 프로젝트를 쓰지만 표는 따로 둔다.
-- 읽을 수 있는 사람은 phys_access에 적힌 계정뿐이다. 가입만 해서는 자료가 보이지 않는다.
create table if not exists public.phys_access (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.phys_topics (
  id text primary key,
  v integer not null default 1,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.phys_files (
  path text primary key,
  mime text not null,
  body text not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.phys_progress (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item text not null check (length(item) <= 40),
  data jsonb not null check (octet_length(data::text) <= 20000),
  updated_at timestamptz not null default now(),
  primary key (owner_id, item)
);
alter table public.phys_access enable row level security;
alter table public.phys_topics enable row level security;
alter table public.phys_files enable row level security;
alter table public.phys_progress enable row level security;
revoke all on public.phys_access, public.phys_topics, public.phys_files, public.phys_progress from public, anon, authenticated;
grant select on public.phys_access, public.phys_topics, public.phys_files to authenticated;
grant select, insert, update, delete on public.phys_progress to authenticated;

create policy "Own access row" on public.phys_access for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Listed users read topics" on public.phys_topics for select to authenticated
  using (exists (select 1 from public.phys_access a where a.user_id = (select auth.uid())));
create policy "Listed users read files" on public.phys_files for select to authenticated
  using (exists (select 1 from public.phys_access a where a.user_id = (select auth.uid())));
create policy "Own progress" on public.phys_progress for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
