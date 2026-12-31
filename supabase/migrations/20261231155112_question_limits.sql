begin;
alter table public.share_links add column read_window timestamptz, add column read_count integer not null default 0;
-- Count successful opens only. Unknown secrets do not allocate tracking records.
create or replace function public.read_questions(p_token text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare result jsonb;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
 update public.share_links l set
  read_window=case when read_window is null or read_window<=now()-interval '1 minute' then now() else read_window end,
  read_count=case when read_window is null or read_window<=now()-interval '1 minute' then 1 else read_count+1 end
 from public.projects p where p.id=l.project_id and p.active_revision=l.revision
  and l.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
  and l.purpose='answers' and l.revoked_at is null and l.submitted_at is null and l.expires_at>now()
  and (l.read_count<60 or l.read_window<=now()-interval '1 minute')
 returning l.payload into result;
 return result;
end $$;
commit;
