-- Delivery Hub v2 — milestones, risk register, activity feed,
-- AI document ingestion fields, report search.

-- ============================================================
-- Milestones (client-facing roadmap by default)
-- ============================================================
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date date,
  status text not null default 'upcoming'
    check (status in ('upcoming', 'in_progress', 'done', 'slipped')),
  visibility text not null default 'client' check (visibility in ('internal', 'client')),
  created_at timestamptz not null default now()
);
create index milestones_project_idx on public.milestones (project_id, due_date);

alter table public.milestones enable row level security;
create policy "milestones_select" on public.milestones
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and visibility = 'client')
  );
create policy "milestones_manage" on public.milestones
  for all using (public.is_internal()) with check (public.is_internal());

-- ============================================================
-- Risk register
-- ============================================================
create table public.risks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text not null default '',
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high', 'critical')),
  likelihood text not null default 'medium'
    check (likelihood in ('low', 'medium', 'high')),
  status text not null default 'open'
    check (status in ('open', 'mitigating', 'closed')),
  owner text not null default '',
  mitigation text not null default '',
  visibility text not null default 'internal' check (visibility in ('internal', 'client')),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('english',
      coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(mitigation, ''))
  ) stored
);
create index risks_project_idx on public.risks (project_id);
create index risks_search_idx on public.risks using gin (search);

alter table public.risks enable row level security;
create policy "risks_select" on public.risks
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and visibility = 'client')
  );
create policy "risks_manage" on public.risks
  for all using (public.is_internal()) with check (public.is_internal());

-- ============================================================
-- Activity feed
-- ============================================================
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  actor uuid references public.profiles (id) on delete set null,
  kind text not null,
  summary text not null,
  visibility text not null default 'internal' check (visibility in ('internal', 'client')),
  created_at timestamptz not null default now()
);
create index activity_project_idx on public.activity (project_id, created_at desc);
create index activity_created_idx on public.activity (created_at desc);

alter table public.activity enable row level security;
create policy "activity_select" on public.activity
  for select using (
    public.is_internal()
    or (public.is_project_member(project_id) and visibility = 'client')
  );
create policy "activity_insert" on public.activity
  for insert with check (public.is_internal());

-- ============================================================
-- AI document ingestion fields on artefacts.
-- content_text holds extracted document text; ai_summary a short digest.
-- The search column is rebuilt to cover both.
-- ============================================================
alter table public.artefacts add column content_text text;
alter table public.artefacts add column ai_summary text;

drop index if exists artefacts_search_idx;
alter table public.artefacts drop column search;
alter table public.artefacts add column search tsvector generated always as (
  to_tsvector('english',
    coalesce(title, '') || ' ' || coalesce(description, '') || ' ' ||
    coalesce(ai_summary, '') || ' ' || left(coalesce(content_text, ''), 100000))
) stored;
create index artefacts_search_idx on public.artefacts using gin (search);

-- ============================================================
-- Status reports become searchable too
-- ============================================================
alter table public.status_reports add column search tsvector generated always as (
  to_tsvector('english',
    coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' ||
    coalesce(highlights, '') || ' ' || coalesce(risks, '') || ' ' ||
    coalesce(next_steps, ''))
) stored;
create index status_reports_search_idx on public.status_reports using gin (search);
