begin;
-- Browser roles cannot update or remove a version. A whole-project cascade
-- can remove approved versions once their project no longer exists.
create function public.guard_version() returns trigger language plpgsql
set search_path='' as $$
begin
  if tg_op='DELETE' then
    if exists(select 1 from public.projects where id=old.project_id) then
      raise exception 'Delete the entire project instead';
    end if;
    return old;
  end if;
  if old.state='approved' or new.snapshot is distinct from old.snapshot
    or (new.project_id,new.revision,new.parent,new.created_at,new.applicability)
      is distinct from (old.project_id,old.revision,old.parent,old.created_at,old.applicability) then
    raise exception 'Immutable version';
  end if;
  return new;
end $$;
create trigger keep_snapshot before update or delete on public.brief_versions
for each row execute function public.guard_version();

create function public.save_brief(p_id uuid,p_revision integer,p_owner uuid,p_snapshot jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid();
  rev integer;
  msg uuid;
  item uuid;
  point jsonb;
  change jsonb;
  label text:=trim(p_snapshot->>'title');
  source text:=p_snapshot->>'text';
begin
  if actor is null or p_owner is distinct from actor then raise exception 'Access denied'; end if;
  if p_revision is null or p_revision<0 or p_id is null or source is null
    or length(trim(source)) not between 1 and 8000
    or jsonb_typeof(p_snapshot->'items') is distinct from 'array'
    or jsonb_typeof(p_snapshot->'draft') is distinct from 'object'
    or octet_length(p_snapshot::text)>2000000 then raise exception 'Invalid snapshot'; end if;

  if p_revision=0 then
    insert into public.projects(id,owner_id,title) values(p_id,actor,label)
      on conflict do nothing;
    if not found then raise exception 'Conflict' using errcode='40001'; end if;
  end if;
  update public.projects set active_revision=active_revision+1,title=label,updated_at=now()
    where id=p_id and owner_id=actor and active_revision=p_revision
    returning active_revision into rev;
  if not found then raise exception 'Conflict' using errcode='40001'; end if;
  update public.share_links set revoked_at=now()
    where project_id=p_id and revoked_at is null and submitted_at is null;
  update public.brief_versions set state='draft'
    where project_id=p_id and revision=p_revision and state in ('awaiting_answers','awaiting_signoff');
  insert into public.brief_versions(project_id,revision,parent,snapshot)
    values(p_id,rev,nullif(p_revision,0),p_snapshot);
  insert into public.messages(project_id,kind,masked_text) values(p_id,'original',source) returning id into msg;
  for point in select jsonb_array_elements(p_snapshot->'items') loop
    change:=p_snapshot->'draft'->'changes'->(point->>'start');
    if strpos(source,point->>'quote')=0 or length(point->>'quote')=0 then raise exception 'Invalid evidence'; end if;
    insert into public.items(project_id,revision,category,decision,body,status,origin,reason)
      values(p_id,rev,point->>'category',point->>'category',coalesce(change->>'value',point->>'quote'),
        coalesce(change->>'status',point->>'status'),case when change is null then 'request' else 'developer' end,
        point->>'reason') returning id into item;
    insert into public.evidence(project_id,revision,item_id,message_id,quote,start_offset,end_offset)
      values(p_id,rev,item,msg,point->>'quote',(point->>'start')::int,(point->>'end')::int);
  end loop;
  insert into public.items(project_id,revision,category,decision,body,status,origin)
    select p_id,rev,substr(key,5),substr(key,5),value->>'value',value->>'status','developer'
    from jsonb_each(p_snapshot->'draft'->'changes') where key like 'gap:%';
  insert into public.questions(project_id,revision,decision,body,priority)
    select p_id,rev,q->>'decision',q->>'body',n::int
    from jsonb_array_elements(p_snapshot->'questions') with ordinality as entries(q,n);
  return rev;
end $$;

create function public.delete_brief(p_id uuid,p_revision integer,p_owner uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or p_owner is distinct from auth.uid() then raise exception 'Access denied'; end if;
  delete from public.projects where id=p_id and owner_id=auth.uid() and active_revision=p_revision;
  if not found then raise exception 'Conflict' using errcode='40001'; end if;
  return true;
end $$;

revoke all on function public.guard_version() from public,anon,authenticated;
revoke all on function public.save_brief(uuid,integer,uuid,jsonb) from public,anon,authenticated;
revoke all on function public.delete_brief(uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.save_brief(uuid,integer,uuid,jsonb) to authenticated;
grant execute on function public.delete_brief(uuid,integer,uuid) to authenticated;
commit;
