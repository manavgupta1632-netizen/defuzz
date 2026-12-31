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
