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
