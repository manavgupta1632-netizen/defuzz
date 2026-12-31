import {PGlite} from "@electric-sql/pglite";
import {readFileSync,readdirSync} from "node:fs";
import {test,expect,beforeAll,afterAll} from "vitest";

const alice="10000000-0000-4000-8000-000000000001";
const bob="10000000-0000-4000-8000-000000000002";
const id="20000000-0000-4000-8000-000000000003";
const db=new PGlite();
const actor=async(user:string)=>db.exec("reset role; set role authenticated; set request.jwt.claim.sub='"+user+"'");
const rows=async(sql:string)=>(await db.query(sql)).rows;

beforeAll(async()=>{
  await db.exec(`
    create role authenticated; create role anon;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
    grant usage on schema auth to authenticated;
    insert into auth.users values ('${alice}'),('${bob}');
  `);
  for(const file of readdirSync("supabase/migrations").filter(f=>f.endsWith(".sql")).sort()){
    await db.exec(readFileSync("supabase/migrations/"+file,"utf8"));
  }
},30000);
afterAll(async()=>{await db.close()});

test("Q19 approval, stale links, requests, access and locked parent history",async()=>{
  const snapshot={title:"Bakery",text:"Owner only",items:[],pending:["Budget","Launch"],
    outputs:{brief:"Generated",checklist:"Build"},draft:{changes:{},edits:{brief:{value:"Five pages"},en:{value:"Private question"}}}};
  const expected={title:"Bakery",revision:1,brief:"Five pages",checklist:"Build",pending:snapshot.pending};
  const save=(rev:number)=>db.query("select save_brief($1,$2,$3,$4)",[id,rev,alice,JSON.stringify(snapshot)]);
  const issue=(t:string,rev=1)=>db.query("select signoff_link($1,$2,'issue',encode(sha256(convert_to($3,'UTF8')),'hex'))",[id,rev,t]);
  const read=async(t:string)=>(await db.query("select read_signoff($1) as scope",[t])).rows[0];
  const decide=(t:string,choice="approved",value="Test Client")=>db.query("select decide_signoff($1,$2,$3)",[t,choice,value]);
  const [a,b,c,d,e,f]=[..."abcdef"].map(x=>x.repeat(64));
  await actor(alice);
  await save(0);
  await actor(bob);
  await expect(issue(a)).rejects.toThrow(/Unavailable/);
  await actor(alice);
  await issue(a);
  await expect(issue(b)).rejects.toThrow(/Finish/);
  await db.query("select signoff_link($1,1,'revoke')",[id]);
  await expect(decide(a)).rejects.toThrow(/Unavailable/);
  await issue(b);
  await db.exec("reset role; update share_links set expires_at=now()");
  await expect(decide(b)).rejects.toThrow(/Unavailable/);
  await actor(alice);
  await issue(c);
  await db.exec("reset role; set role anon");
  expect(await read(c)).toEqual({scope:expected});
  expect(await rows("select read_questions('"+c+"') as result")).toEqual([{result:null}]);
  await expect(db.query("select submit_answers($1,'{}')",[c])).rejects.toThrow(/Unavailable/);
  for(const value of ["  ","a".repeat(81),"a\nb"])await expect(decide(c,"approved",value)).rejects.toThrow(/Invalid/);
  await expect(decide(c,"invalid","x")).rejects.toThrow(/Invalid/);
  await decide(c,"changes","Clarify [EMAIL_1]");
  await expect(decide(c)).rejects.toThrow(/Unavailable/);
  await actor(alice);
  expect(await rows("select state from brief_versions")).toEqual([{state:"draft"}]);
  await issue(d);
  await decide(d);
  expect(await read(d)).toEqual({scope:null});
  await expect(issue(e)).rejects.toThrow(/Finish/);
  const before=await rows("select * from brief_versions where revision=1");
  expect(before[0]).toMatchObject({snapshot,state:"approved",approver_name:"Test Client"});
  await save(1);
  await issue(e,2);
  await save(2);
  await expect(decide(e)).rejects.toThrow(/Unavailable/);
  await issue(f,3);
  await decide(f);
  expect(await rows("select * from brief_versions where revision=1")).toEqual(before);
  expect(await rows("select outcome,masked_note,scope from approval_decisions where revision=1 order by created_at"))
    .toEqual([{outcome:"changes",masked_note:"Clarify [EMAIL_1]",scope:expected},{outcome:"approved",masked_note:null,scope:expected}]);
  await actor(bob);
  expect(await rows("select * from approval_decisions")).toEqual([]);
  await actor(alice);
  await db.query("select delete_brief($1,3,$2)",[id,alice]);
  await db.exec("reset role");
  expect(await rows("select * from approval_decisions")).toEqual([]);
});

test("Q12 two authenticated guest IDs and an unauthenticated role are isolated",async()=>{
  await db.exec(`insert into public.projects(id,owner_id,title) values ('${id}','${alice}','A');
    insert into public.messages(project_id,kind,masked_text) values ('${id}','original','[EMAIL_1]');`);
  await actor(alice);
  expect(await rows("select * from messages")).toHaveLength(1);
  await actor(bob);
  expect(await rows("select * from projects")).toHaveLength(0);
  expect(await rows("select * from messages")).toHaveLength(0);
  for(const sql of ["update projects set title='B'","delete from projects","select * from share_links",
    "insert into messages(project_id,kind,masked_text) values ('"+id+"','original','bad')"]){
    await expect(db.exec(sql)).rejects.toThrow(/permission denied/i);
  }
  await db.exec("reset role; set role anon");
  await expect(db.exec("select * from projects")).rejects.toThrow(/permission denied/i);
  await db.exec("reset role; delete from projects");
  expect(await rows("select * from messages")).toHaveLength(0);
});
test("Q12/Q17 atomic revisions, link revocation, approved history and cascade",async()=>{
  const point={category:"Deliverable",quote:"website",start:3,end:10,status:"Confirmed",reason:"explicit"};
  const snapshot={title:"Bakery",text:"📚 website [EMAIL_1]",items:[point],draft:{changes:{},edits:{}},
    questions:[{decision:"Pages",body:"Which pages?"}]};
  const save=(revision:number,owner=alice,data=snapshot)=>db.query(
    "select save_brief($1,$2,$3,$4) as revision",[id,revision,owner,JSON.stringify(data)]);
  const remove=(revision:number,owner=alice)=>db.query("select delete_brief($1,$2,$3)",[id,revision,owner]);
  await actor(alice);
  expect((await save(0)).rows).toEqual([{revision:1}]);
  const tables=["projects","brief_versions","messages","items","evidence","questions"];
  for(const table of tables) expect(await rows("select * from "+table)).toHaveLength(1);
  await actor(bob);
  for(const table of tables) expect(await rows("select * from "+table)).toHaveLength(0);
  for(const owner of [alice,bob]){
    await expect(save(1,owner)).rejects.toThrow(/Access denied|Conflict/);
    await expect(remove(1,owner)).rejects.toThrow(/Access denied|Conflict/);
  }
  await db.exec(`reset role; update brief_versions set state='awaiting_signoff';
    insert into share_links(project_id,revision,purpose,payload,token_hash)
    values ('${id}',1,'signoff','{}','fixture')`);
  await actor(alice);
  await expect(save(1,alice,{...snapshot,items:[{...point,quote:"absent"}]})).rejects.toThrow(/Invalid evidence/);
  await save(1);
  await expect(save(1)).rejects.toThrow(/Conflict/);
  await expect(remove(1)).rejects.toThrow(/Conflict/);
  await db.exec("reset role");
  expect(await rows("select * from share_links where revoked_at is null")).toHaveLength(0);
  await db.exec("update brief_versions set state='approved',approved_at=now() where revision=2");
  await expect(db.exec("update brief_versions set snapshot='{}' where revision=2")).rejects.toThrow(/Immutable/);
  await actor(alice);
  await save(2);
  expect(await rows("select revision from brief_versions where state='approved'")).toEqual([{revision:2}]);
  await remove(3);
  await db.exec("reset role");
  for(const table of [...tables,"share_links"]) expect(await rows("select * from "+table)).toHaveLength(0);
});

test("Q11/Q18 scoped links, expiry, replacement and atomic single submission",async()=>{
  await actor(alice);
  const payload={title:"Bakery",text:"Private notes",items:[],draft:{changes:{}},
    questions:["Which pages?","When?","Hidden"].map(body=>({decision:"manual",body}))};
  await db.query("select save_brief($1,0,$2,$3)",[id,alice,JSON.stringify(payload)]);
  const ids=(await db.query<{id:string}>("select id from questions order by priority limit 2")).rows.map(q=>q.id);
  const issue=(token:string)=>db.query("select question_link($1,1,'issue',encode(sha256(convert_to($2,'UTF8')),'hex'),$3)",[id,token,ids]);
  const read=async(token:string)=>(await db.query("select read_questions($1) as result",[token])).rows[0];
  const submit=(data:object)=>db.query("select submit_answers($1,$2)",["c".repeat(64),JSON.stringify(data)]);
  const a="a".repeat(64),b="b".repeat(64),c="c".repeat(64);
  await actor(bob);
  await expect(issue(a)).rejects.toThrow(/Conflict/);
  await actor(alice);
  await issue(a);
  await db.exec("reset role; set role anon");
  expect(await read(a)).toEqual({result:{title:"Bakery",questions:ids.map((id,i)=>({id,body:payload.questions[i].body}))}});
  await db.exec("reset role; update share_links set read_count=60");
  expect(await read(a)).toEqual({result:null});
  await db.exec("update share_links set read_window=now()-interval '2 minutes'");
  expect(await read(a)).not.toEqual({result:null});
  await db.exec("update share_links set purpose='signoff'");
  expect(await read(a)).toEqual({result:null});
  await db.exec("update share_links set purpose='answers',expires_at=now()");
  expect(await read(a)).toEqual({result:null});
  await actor(alice);
  await issue(b);
  await db.query("select question_link($1,1,'revoke')",[id]);
  expect(await read(b)).toEqual({result:null});
  await issue(c);
  await db.exec("reset role; set role anon");
  await expect(submit({[ids[0]]:"soon"})).rejects.toThrow(/Invalid reply/);
  const replies={[ids[0]]:"soon",[ids[1]]:null};
  await submit(replies);
  await expect(submit(replies)).rejects.toThrow(/Unavailable/);
  expect(await read(c)).toEqual({result:null});
  await actor(alice);
  expect(await rows("select * from client_answers where review_state='pending'")).toHaveLength(2);
  expect(await rows("select masked_text from messages where kind='client_answer'")).toEqual([{masked_text:"soon"}]);
  const link=(await db.query<{link_id:string}>("select link_id from client_answers")).rows[0].link_id;
  const decide=(value:string)=>db.query("select review_answers($1,1,$2,$3,$4)",[id,link,
    JSON.stringify({[ids[0]]:value,[ids[1]]:"reject"}),JSON.stringify(payload)]);
  await expect(decide("accept")).rejects.toThrow(/Invalid evidence/);
  await expect(db.query("select save_brief($1,1,$2,$3)",[id,alice,JSON.stringify(payload)])).rejects.toThrow(/pending replies/);
  await decide("ask");
  await expect(decide("ask")).rejects.toThrow(/Conflict/);
  await issue("d".repeat(64));
  await db.query("select submit_answers($1,$2)",["d".repeat(64),JSON.stringify({...replies,[ids[0]]:"seven pages"})]);
  const next=(await db.query<{link_id:string}>("select link_id from client_answers where review_state='pending'")).rows[0].link_id;
  const accept=()=>db.query("select review_answers($1,1,$2,$3,$4) as revision",[id,next,
    JSON.stringify({[ids[0]]:"accept",[ids[1]]:"reject"}),
    JSON.stringify({...payload,responses:[{id:ids[0],answer:"seven pages"}]})]);
  expect((await accept()).rows).toEqual([{revision:2}]);
  await expect(accept()).rejects.toThrow(/Conflict/);
  await db.exec("reset role; delete from projects");
});
