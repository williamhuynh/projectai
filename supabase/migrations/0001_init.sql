-- Delivery Hub — initial schema
-- Roles: admin / team (internal), client (external, per-project access)

-- ============================================================
-- Profiles
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'client' check (role in ('admin', 'team', 'client')),
  organisation text not null default '',
  created_at timestamptz not null default now()
);

-- Keep profiles in sync with auth.users (role/name passed via user_metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, organisation)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'client'),
    coalesce(new.raw_user_meta_data ->> 'organisation', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- RLS helper functions (security definer so they bypass RLS on profiles)
-- ============================================================
create or replace function public.current_app_role()
returns text
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_internal()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_app_role() in ('admin', 'team'), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_app_role() = 'admin', false);
$$;

create or replace function public.is_project_member(pid uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = pid and user_id = auth.uid()
  );
$$;

create or replace function public.can_view_project(pid uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_internal() or public.is_project_member(pid);
$$;

-- ============================================================
-- Projects
-- ============================================================
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  client_name text not null default '',
  description text not null default '',
  status text not null default 'discovery'
    check (status in ('discovery', 'in_delivery', 'on_hold', 'completed')),
  health text not null default 'green' check (health in ('green', 'amber', 'red')),
  phase text not null default '',
  progress int not null default 0 check (progress between 0 and 100),
  start_date date,
  target_end_date date,
  tags text[] not null default '{}',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role text not null default 'member'
    check (member_role in ('lead', 'member', 'client')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- ============================================================
-- Status reports
-- ============================================================
create table public.status_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  period text not null default '',
  rag text not null default 'green' check (rag in ('green', 'amber', 'red')),
  summary text not null default '',
  highlights text not null default '',
  risks text not null default '',
  next_steps text not null default '',
  published boolean not null default false,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ============================================================
-- Artefacts (uploaded files and external links)
-- ============================================================
create table public.artefacts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text not null default '',
  type text not null default 'other' check (type in (
    'presentation', 'update_pack', 'brd', 'solution_design', 'architecture',
    'contract', 'report', 'data', 'other'
  )),
  file_path text,
  file_name text,
  external_url text,
  visibility text not null default 'internal' check (visibility in ('internal', 'client')),
  version text not null default 'v1',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) stored
);
create index artefacts_search_idx on public.artefacts using gin (search);
create index artefacts_project_idx on public.artefacts (project_id);

-- ============================================================
-- Decisions log
-- ============================================================
create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  decision text not null default '',
  rationale text not null default '',
  alternatives text not null default '',
  status text not null default 'accepted' check (status in ('proposed', 'accepted', 'superseded')),
  decided_on date not null default current_date,
  visibility text not null default 'internal' check (visibility in ('internal', 'client')),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('english',
      coalesce(title, '') || ' ' || coalesce(decision, '') || ' ' || coalesce(rationale, ''))
  ) stored
);
create index decisions_search_idx on public.decisions using gin (search);
create index decisions_project_idx on public.decisions (project_id);

-- ============================================================
-- Knowledge base sections (use case, requirements, solution, architecture, lessons)
-- ============================================================
create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  section text not null check (section in (
    'use_case', 'requirements', 'solution', 'architecture', 'integrations',
    'lessons_learned', 'links', 'other'
  )),
  title text not null,
  content text not null default '',
  visibility text not null default 'internal' check (visibility in ('internal', 'client')),
  updated_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) stored
);
create index knowledge_search_idx on public.knowledge_entries using gin (search);
create index knowledge_project_idx on public.knowledge_entries (project_id);

-- ============================================================
-- AI chat conversations
-- ============================================================
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index chat_messages_conversation_idx on public.chat_messages (conversation_id);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.status_reports enable row level security;
alter table public.artefacts enable row level security;
alter table public.decisions enable row level security;
alter table public.knowledge_entries enable row level security;
alter table public.conversations enable row level security;
alter table public.chat_messages enable row level security;

-- profiles
create policy "profiles_select_own_or_internal" on public.profiles
  for select using (id = auth.uid() or public.is_internal());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_app_role());
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

-- projects
create policy "projects_select" on public.projects
  for select using (public.can_view_project(id));
create policy "projects_insert" on public.projects
  for insert with check (public.is_internal());
create policy "projects_update" on public.projects
  for update using (public.is_internal());
create policy "projects_delete" on public.projects
  for delete using (public.is_admin());

-- project_members
create policy "members_select" on public.project_members
  for select using (public.can_view_project(project_id));
create policy "members_manage" on public.project_members
  for all using (public.is_internal()) with check (public.is_internal());

-- status_reports: clients only see published reports on their projects
create policy "reports_select" on public.status_reports
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and published = true)
  );
create policy "reports_manage" on public.status_reports
  for all using (public.is_internal()) with check (public.is_internal());

-- artefacts: clients only see client-visible artefacts on their projects
create policy "artefacts_select" on public.artefacts
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and visibility = 'client')
  );
create policy "artefacts_manage" on public.artefacts
  for all using (public.is_internal()) with check (public.is_internal());

-- decisions
create policy "decisions_select" on public.decisions
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and visibility = 'client')
  );
create policy "decisions_manage" on public.decisions
  for all using (public.is_internal()) with check (public.is_internal());

-- knowledge entries
create policy "knowledge_select" on public.knowledge_entries
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and visibility = 'client')
  );
create policy "knowledge_manage" on public.knowledge_entries
  for all using (public.is_internal()) with check (public.is_internal());

-- conversations & messages: strictly private to their owner
create policy "conversations_owner" on public.conversations
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "chat_messages_owner" on public.chat_messages
  for all using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

-- ============================================================
-- Storage bucket for artefact files (private; downloads go via
-- server-generated signed URLs after an RLS-checked artefact lookup)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('artefacts', 'artefacts', false)
on conflict (id) do nothing;

create policy "artefact_files_internal_all" on storage.objects
  for all using (bucket_id = 'artefacts' and public.is_internal())
  with check (bucket_id = 'artefacts' and public.is_internal());
