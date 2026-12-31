begin;
-- Do not let an ordinary save bury an incoming reply, including a concurrent submit.
create function public.guard_pending_answers() returns trigger language plpgsql set search_path='' as $$
begin
 if exists(select from public.client_answers where project_id=old.id and revision=old.active_revision and review_state='pending')
 then raise exception 'Review pending replies first'; end if;
 return new;
end $$;
revoke all on function public.guard_pending_answers() from public,anon,authenticated;
create trigger review_before_save before update of active_revision on public.projects
 for each row execute function public.guard_pending_answers();

create function public.review_answers(p_id uuid,p_rev int,p_link uuid,p_choices jsonb,p_snapshot jsonb)
returns int language plpgsql security definer set search_path='' as $$
declare
 reply record;
 choice text;
 approved boolean:=false;
begin
 perform 1 from public.projects where id=p_id and owner_id=auth.uid() and active_revision=p_rev for update;
 if not found then raise exception 'Conflict' using errcode='40001'; end if;
 if jsonb_typeof(p_choices) is distinct from 'object' then raise exception 'Invalid review'; end if;
 for reply in select a.question_id,a.not_sure,m.masked_text from public.client_answers a
   left join public.messages m on m.project_id=a.project_id and m.id=a.message_id
   where a.project_id=p_id and a.revision=p_rev and a.link_id=p_link and a.review_state='pending'
 loop
  choice:=p_choices->>reply.question_id::text;
  if choice is null or choice not in ('accept','reject','ask') then raise exception 'Incomplete review'; end if;
  if choice='accept' then
   if reply.not_sure or reply.masked_text is null or lower(trim(reply.masked_text)) in ('soon','maybe','not sure','asap','tbd')
     or not coalesce(p_snapshot->'responses' @> jsonb_build_array(jsonb_build_object('id',reply.question_id,'answer',reply.masked_text)),false)
    then raise exception 'Invalid evidence'; end if;
   approved:=true;
  end if;
  update public.client_answers set review_state=choice where project_id=p_id and revision=p_rev
    and link_id=p_link and question_id=reply.question_id;
  p_choices:=p_choices-reply.question_id::text;
 end loop;
 if not found or p_choices<>'{}'::jsonb then raise exception 'Conflict' using errcode='40001'; end if;
 update public.brief_versions set state='draft' where project_id=p_id and revision=p_rev and state='awaiting_answers';
 if approved then return public.save_brief(p_id,p_rev,auth.uid(),p_snapshot); end if;
 return p_rev;
end $$;
revoke all on function public.review_answers(uuid,int,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.review_answers(uuid,int,uuid,jsonb,jsonb) to authenticated;
commit;
