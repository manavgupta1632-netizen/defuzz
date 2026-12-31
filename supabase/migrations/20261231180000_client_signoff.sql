begin;
-- Preserve precisely the projection the client saw, even after rendering rules change.
alter table public.approval_decisions add column scope jsonb;
create unique index one_approval_per_version on public.approval_decisions(project_id,revision)
 where outcome='approved';

create function public.signoff_link(p_id uuid,p_rev int,p_action text default 'status',p_hash text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v public.brief_versions;
 current_rev int;
 sheet jsonb;
 expires timestamptz;
begin
 select active_revision into current_rev from public.projects where id=p_id and owner_id=auth.uid() for update;
 if not found then raise exception 'Unavailable'; end if;
 select * into v from public.brief_versions where project_id=p_id and revision=p_rev;
 if not found then raise exception 'Unavailable'; end if;
 if p_action is null or p_action not in ('status','issue','revoke') then raise exception 'Invalid action'; end if;
 if p_action<>'status' and current_rev<>p_rev then raise exception 'Conflict' using errcode='40001'; end if;
 -- Explicit whitelist. Raw messages, evidence, internal edits and hidden translations stay private.
 sheet:=jsonb_build_object('revision',p_rev,'title',v.snapshot->>'title',
  'brief',coalesce(v.snapshot#>>'{draft,edits,brief,value}',v.snapshot#>>'{outputs,brief}'),
  'checklist',coalesce(v.snapshot#>>'{draft,edits,checklist,value}',v.snapshot#>>'{outputs,checklist}'),
  'pending',coalesce((select jsonb_agg(x.value order by x.n) from
    jsonb_array_elements_text(v.snapshot->'pending') with ordinality x(value,n)),'[]'::jsonb));
 if current_rev=p_rev and v.state in ('awaiting_signoff','awaiting_answers') then
  update public.share_links set revoked_at=now() where project_id=p_id and revision=p_rev
   and submitted_at is null and revoked_at is null and expires_at<=now();
  if not exists(select from public.share_links where project_id=p_id and revision=p_rev and submitted_at is null and revoked_at is null)
    and not exists(select from public.client_answers where project_id=p_id and revision=p_rev and review_state='pending') then
   update public.brief_versions set state='draft' where project_id=p_id and revision=p_rev;
   v.state:='draft';
  end if;
 end if;
 if p_action='issue' then
  if v.state<>'draft' or exists(select from public.client_answers where project_id=p_id and revision=p_rev and review_state='pending')
   then raise exception 'Finish the current review first'; end if;
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or coalesce(sheet->>'brief','') !~ '[^[:space:]]'
    or sheet->>'checklist' is null or jsonb_typeof(v.snapshot->'pending') is distinct from 'array'
   then raise exception 'Incomplete snapshot'; end if;
  if (select count(*) from public.share_links where project_id=p_id and expires_at>now()+interval '6 days 23 hours')>=30
    then raise exception 'Limit reached'; end if;
  insert into public.share_links(project_id,revision,purpose,payload,token_hash)
    values(p_id,p_rev,'signoff',sheet,p_hash);
  update public.brief_versions set state='awaiting_signoff' where project_id=p_id and revision=p_rev;
  v.state:='awaiting_signoff';
 elsif p_action='revoke' and v.state='awaiting_signoff' then
  update public.share_links set revoked_at=now() where project_id=p_id and revision=p_rev
    and purpose='signoff' and submitted_at is null and revoked_at is null;
  update public.brief_versions set state='draft' where project_id=p_id and revision=p_rev;
  v.state:='draft';
 end if;
 select max(expires_at) into expires from public.share_links where project_id=p_id and revision=p_rev
   and purpose='signoff' and revoked_at is null and submitted_at is null;
 return jsonb_build_object('state',v.state,'latest',current_rev,'expires',expires,'scope',sheet,
  'history',coalesce((select jsonb_agg(jsonb_build_object('outcome',outcome,'at',created_at,
     'name',display_name,'note',masked_note,'scope',scope) order by created_at desc)
   from public.approval_decisions where project_id=p_id and revision=p_rev),'[]'::jsonb));
end $$;

create function public.read_signoff(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
 update public.share_links l set
  read_window=case when read_window is null or read_window<=now()-interval '1 minute' then now() else read_window end,
  read_count=case when read_window is null or read_window<=now()-interval '1 minute' then 1 else read_count+1 end
 from public.projects p join public.brief_versions v on v.project_id=p.id and v.revision=p.active_revision
 where l.project_id=p.id and l.revision=p.active_revision and v.state='awaiting_signoff'
  and l.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') and l.purpose='signoff'
  and l.revoked_at is null and l.submitted_at is null and l.expires_at>clock_timestamp()
  and (l.read_count<60 or l.read_window<=now()-interval '1 minute')
 returning l.payload into result;
 return result;
end $$;

create function public.decide_signoff(p_token text,p_outcome text,p_value text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 l public.share_links;
 decided timestamptz;
 signature text;
begin
 if p_outcome is null or p_outcome not in ('approved','changes') or p_value is null or p_value !~ '[^[:space:]]'
    or length(p_value)>(case when p_outcome='approved' then 80 else 1000 end)
    or (p_outcome='approved' and p_value ~ '[[:cntrl:]]') then raise exception 'Invalid decision'; end if;
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'Unavailable'; end if;
 select * into l from public.share_links where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
  and purpose='signoff' and submitted_at is null and revoked_at is null and expires_at>clock_timestamp();
 if not found then raise exception 'Unavailable'; end if;
 -- Same lock order as save, revoke and question submission. Recheck after waiting.
 perform 1 from public.projects where id=l.project_id and active_revision=l.revision for update;
 if not found then raise exception 'Unavailable'; end if;
 decided:=clock_timestamp();
 update public.share_links set submitted_at=decided where project_id=l.project_id and revision=l.revision
   and id=l.id and purpose='signoff' and submitted_at is null and revoked_at is null and expires_at>decided;
 if not found then raise exception 'Unavailable'; end if;
 if p_outcome='approved' then signature:=trim(p_value); end if;
 update public.brief_versions set state=case when signature is null then 'draft' else 'approved' end,
   approver_name=signature, approved_at=case when signature is not null then decided end
   where project_id=l.project_id and revision=l.revision and state='awaiting_signoff';
 if not found then raise exception 'Unavailable'; end if;
 insert into public.approval_decisions(project_id,revision,link_id,outcome,display_name,masked_note,created_at,scope)
   values(l.project_id,l.revision,l.id,p_outcome,signature,case when signature is null then trim(p_value) end,decided,l.payload);
 update public.share_links set revoked_at=decided where project_id=l.project_id and revision=l.revision
   and revoked_at is null and submitted_at is null;
 return true;
end $$;
revoke all on function public.signoff_link(uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.signoff_link(uuid,int,text,text) to authenticated;
revoke all on function public.read_signoff(text),public.decide_signoff(text,text,text) from public;
grant execute on function public.read_signoff(text),public.decide_signoff(text,text,text) to anon,authenticated;
commit;
