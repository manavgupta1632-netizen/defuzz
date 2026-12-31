begin;
create function public.submit_answers(p_token text,p_answers jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 link public.share_links;
 q jsonb;
 a jsonb;
 msg uuid;
 unsure boolean;
begin
 if jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text)>50000 then raise exception 'Invalid reply'; end if;
 select * into link from public.share_links where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
  and purpose='answers' and p_token ~ '^[0-9a-f]{64}$';
 if not found then raise exception 'Unavailable'; end if;
 perform 1 from public.projects where id=link.project_id and active_revision=link.revision for update;
 if not found then raise exception 'Unavailable'; end if;
 update public.share_links set submitted_at=clock_timestamp() where project_id=link.project_id and revision=link.revision
  and id=link.id and purpose='answers' and submitted_at is null and revoked_at is null and expires_at>clock_timestamp();
 if not found then raise exception 'Unavailable'; end if;
 for q in select jsonb_array_elements(link.payload->'questions') loop
  a:=p_answers->(q->>'id');
  unsure:=a='null'::jsonb;
  msg:=null;
  if a is null then raise exception 'Invalid reply'; end if;
  if not unsure then
   if jsonb_typeof(a)<>'string' or length(btrim(a#>>'{}')) not between 1 and 1000 or (a#>>'{}') !~ '[^[:space:]]'
    then raise exception 'Invalid reply'; end if;
   insert into public.messages(project_id,kind,masked_text) values(link.project_id,'client_answer',a#>>'{}') returning id into msg;
  end if;
  insert into public.client_answers(project_id,revision,link_id,question_id,message_id,not_sure)
   values(link.project_id,link.revision,link.id,(q->>'id')::uuid,msg,unsure);
  p_answers:=p_answers-(q->>'id');
 end loop;
 if p_answers<>'{}'::jsonb then raise exception 'Invalid reply'; end if;
 return true;
end $$;
revoke all on function public.submit_answers(text,jsonb) from public;
grant execute on function public.submit_answers(text,jsonb) to anon,authenticated;
commit;
