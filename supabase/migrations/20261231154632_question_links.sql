begin;
create index links_revision on public.share_links(project_id,revision,purpose);
-- Owner controls. Only the client sees the original random secret.
create function public.question_link(p_id uuid,p_rev int,p_action text default 'status',
 p_hash text default null,p_ids uuid[] default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 label text;
 frozen jsonb;
 active boolean;
begin
 select title into label from public.projects where id=p_id and owner_id=auth.uid()
  and active_revision=p_rev for update;
 if not found then raise exception 'Conflict' using errcode='40001'; end if;
 if p_action='issue' then
  if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or coalesce(cardinality(p_ids),0) not between 1 and 10
   then raise exception 'Invalid selection'; end if;
  if (select count(*) from public.share_links where project_id=p_id and
   expires_at>now()+interval '6 days 23 hours')>=30 then raise exception 'Limit reached'; end if;
  if exists(select from public.client_answers where project_id=p_id and revision=p_rev and review_state='pending')
   then raise exception 'Review replies first'; end if;
  select jsonb_agg(jsonb_build_object('id',id,'body',body) order by priority)
    into frozen from public.questions where project_id=p_id and revision=p_rev and id=any(p_ids)
     and length(trim(body)) between 1 and 600;
  if jsonb_array_length(frozen) is distinct from cardinality(p_ids) then raise exception 'Invalid selection'; end if;
  update public.brief_versions set state='awaiting_answers' where project_id=p_id and revision=p_rev
   and state in ('draft','awaiting_answers');
  if not found then raise exception 'Unavailable'; end if;
 end if;
 update public.share_links set revoked_at=now() where project_id=p_id and revision=p_rev and purpose='answers'
   and submitted_at is null and revoked_at is null and (p_action in ('issue','revoke') or expires_at<=now());
 if p_action='issue' then
  insert into public.share_links(project_id,revision,purpose,payload,token_hash)
   values(p_id,p_rev,'answers',jsonb_build_object('title',label,'questions',frozen),p_hash);
 end if;
 select exists(select from public.share_links where project_id=p_id and revision=p_rev and purpose='answers'
   and submitted_at is null and revoked_at is null and expires_at>now()) into active;
 if not active and not exists(select from public.client_answers where project_id=p_id and revision=p_rev and review_state='pending') then
  update public.brief_versions set state='draft' where project_id=p_id and revision=p_rev and state='awaiting_answers';
 end if;
 return jsonb_build_object('active',active);
end $$;

create function public.read_questions(p_token text) returns jsonb language sql stable security definer set search_path='' as $$
 select l.payload from public.share_links l join public.projects p on p.id=l.project_id and p.active_revision=l.revision
 where p_token ~ '^[0-9a-f]{64}$' and l.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
 and l.purpose='answers' and l.revoked_at is null and l.submitted_at is null and l.expires_at>now()
$$;
revoke all on function public.question_link(uuid,int,text,text,uuid[]) from public,anon,authenticated;
grant execute on function public.question_link(uuid,int,text,text,uuid[]) to authenticated;
revoke all on function public.read_questions(text) from public;
grant execute on function public.read_questions(text) to anon,authenticated;
commit;
