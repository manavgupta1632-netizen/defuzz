begin;
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 100),
  active_revision int not null default 0 check(active_revision>=0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index projects_owner on public.projects(owner_id,updated_at desc);
create table public.brief_versions (
  project_id uuid references public.projects on delete cascade,
  revision int check(revision>0), parent int,
  state text not null default 'draft' check(state in ('draft','awaiting_answers','awaiting_signoff','approved')),
  snapshot jsonb not null check(jsonb_typeof(snapshot)='object'),
  applicability jsonb not null default '{}',
  created_at timestamptz not null default now(),
  approved_at timestamptz, approver_name text,
  primary key(project_id,revision),
  foreign key(project_id,parent) references public.brief_versions,
  check(parent is null or parent<revision),
  check((state='approved')=(approved_at is not null))
);
create table public.messages (
  project_id uuid references public.projects on delete cascade,
  id uuid default gen_random_uuid(), kind text not null check(kind in ('original','client_answer','change')),
  masked_text text not null check(length(masked_text) between 1 and 8000),
  created_at timestamptz not null default now(), primary key(project_id,id)
);
create table public.items (
  project_id uuid, revision int, id uuid default gen_random_uuid(),
  category text not null, decision text not null, body text not null,
  status text not null check(status in ('Confirmed','Unclear','Missing')),
  origin text not null check(origin in ('request','client_answer','developer')),
  reason text, primary key(project_id,revision,id),
  foreign key(project_id,revision) references public.brief_versions on delete cascade
);
create table public.evidence (
  project_id uuid, revision int, item_id uuid, message_id uuid,
  quote text not null, start_offset int check(start_offset>=0), end_offset int not null check(end_offset>start_offset),
  primary key(project_id,revision,item_id,message_id,start_offset),
  foreign key(project_id,revision,item_id) references public.items on delete cascade,
  foreign key(project_id,message_id) references public.messages on delete cascade
);
create table public.questions (
  project_id uuid, revision int, id uuid default gen_random_uuid(), decision text not null,
  body text not null, priority int not null, state text not null default 'open',
  primary key(project_id,revision,id),
  foreign key(project_id,revision) references public.brief_versions on delete cascade
);
create table public.share_links (
  project_id uuid, revision int, id uuid default gen_random_uuid(),
  purpose text not null check(purpose in ('answers','signoff')),
  payload jsonb not null, token_hash text unique not null,
  expires_at timestamptz not null default now()+interval '7 days',
  revoked_at timestamptz, submitted_at timestamptz, primary key(project_id,revision,id),
  foreign key(project_id,revision) references public.brief_versions on delete cascade
);
create table public.client_answers (
  project_id uuid, revision int, link_id uuid, question_id uuid, message_id uuid,
  not_sure boolean not null default false, review_state text not null default 'pending',
  primary key(project_id,revision,link_id,question_id),
  foreign key(project_id,revision,link_id) references public.share_links on delete cascade,
  foreign key(project_id,revision,question_id) references public.questions on delete cascade,
  foreign key(project_id,message_id) references public.messages on delete cascade
);
create table public.approval_decisions (
  project_id uuid, revision int, link_id uuid, outcome text not null check(outcome in ('approved','changes')),
  masked_note text, display_name text, created_at timestamptz not null default now(),
  primary key(project_id,revision,link_id),
  foreign key(project_id,revision,link_id) references public.share_links on delete cascade
);
create table public.scope_changes (
  project_id uuid, revision int, id uuid default gen_random_uuid(),
  message_id uuid not null, item_id uuid, kind text not null check(kind in ('Added','Changed','Removed','Covered','Unclear')),
  new_text text, quote text, decision text, applied_revision int,
  primary key(project_id,revision,id),
  foreign key(project_id,revision) references public.brief_versions on delete cascade,
  foreign key(project_id,revision,item_id) references public.items on delete cascade,
  foreign key(project_id,message_id) references public.messages on delete cascade,
  foreign key(project_id,applied_revision) references public.brief_versions
);

-- Guest sessions have authenticated role and their own auth.uid().
-- All mutations go through owner-checked RPCs. No direct table writes.
alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;
grant select on public.projects to authenticated;
create policy own_projects on public.projects for select to authenticated using(owner_id=(select auth.uid()));
do $$
declare rel text;
begin
  foreach rel in array array['brief_versions','messages','items','evidence','questions','share_links',
    'client_answers','approval_decisions','scope_changes'] loop
    execute format('alter table public.%I enable row level security',rel);
    execute format('revoke all on public.%I from public, anon, authenticated',rel);
    if rel <> 'share_links' then
      execute format('grant select on public.%I to authenticated',rel);
      execute format('create policy own_rows on public.%I for select to authenticated using
        (exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid())))',rel);
    end if;
  end loop;
end $$;
commit;
