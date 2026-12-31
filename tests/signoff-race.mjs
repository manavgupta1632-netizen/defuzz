// Local disposable PostgreSQL only. Two independent clients must both wait for the same project row.
import {createRequire} from "node:module";
import {randomBytes,randomUUID} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync,readdirSync,mkdtempSync,writeFileSync,unlinkSync} from "node:fs";
import {resolve,join} from "node:path";
import assert from "node:assert/strict";
const root=resolve("private/pg-test");
const {Client}=createRequire(join(root,"local.cjs"))("pg");
const bin=join(root,"node_modules/@embedded-postgres/windows-x64/native/bin");
const dir=mkdtempSync(join(root,"run-"));
const password=randomBytes(24).toString("hex");
const file=join(dir,"pw");
const data=join(dir,"database");
const port=53000+Math.floor(Math.random()*8000);
const run=(name,args)=>execFileSync(join(bin,name+".exe"),args,{windowsHide:true,stdio:"ignore",timeout:30000});
writeFileSync(file,password);
try{run("initdb",["-D",data,"-U","postgres","--auth=scram-sha-256","--pwfile",file,"-E","UTF8","--locale=C"])}
finally{unlinkSync(file)}
run("pg_ctl",["-D",data,"-l",join(dir,"server.log"),"-o","-p "+port+" -h 127.0.0.1","-w","start"]);
const clients=Array.from({length:4},()=>new Client({host:"127.0.0.1",user:"postgres",database:"postgres",password,port}));
const [admin,owner,a,b]=clients;
try{
  await Promise.all(clients.map(c=>c.connect()));
  const uid=randomUUID(),id=randomUUID(),token=randomBytes(32).toString("hex");
  await admin.query(`create role authenticated; create role anon; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $fn$
     select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $fn$;
    grant usage on schema auth to authenticated;
    insert into auth.users values ('${uid}');`);
  for(const f of readdirSync("supabase/migrations").filter(f=>f.endsWith(".sql")).sort()){
    await admin.query(readFileSync("supabase/migrations/"+f,"utf8"));
  }
  await owner.query(`set role authenticated; set request.jwt.claim.sub='${uid}'`);
  for(const c of [a,b])await c.query("set role anon; set statement_timeout='10s'");
  const snap={text:"private",title:"Race",pending:["Budget"],outputs:{brief:"Five pages",checklist:"Build"},items:[],draft:{changes:{}}};
  await owner.query("select save_brief($1,0,$2,$3)",[id,uid,snap]);
  await owner.query("select signoff_link($1,1,'issue',encode(sha256(convert_to($2,'UTF8')),'hex'))",[id,token]);
  await admin.query("begin");
  await admin.query("select id from projects where id=$1 for update",[id]);
  const race=Promise.allSettled([a.query("select decide_signoff($1,'approved','Test Client')",[token]),
    b.query("select decide_signoff($1,'changes','Revise')",[token])]);
  let waiting=0;
  for(let i=0;i<80&&waiting<2;i++){
    const result=await admin.query("select count(*)::int as n from pg_locks where not granted and pid=any($1::int[])",[[a.processID,b.processID]]);
    waiting=result.rows[0].n;
    if(waiting<2)await new Promise(r=>setTimeout(r,25));
  }
  await admin.query("commit");
  const results=await race;
  assert.equal(waiting,2);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(results.find(r=>r.status==="rejected").reason.message,"Unavailable");
  const records=await admin.query("select outcome,state,snapshot from approval_decisions join brief_versions using(project_id,revision)");
  assert.equal(records.rowCount,1);
  const row=records.rows[0];
  assert.equal(row.state,row.outcome==="approved"?"approved":"draft");
  assert.deepEqual(row.snapshot,snap);
  console.log("Q19 passed: two blocked database sessions, one committed decision, immutable snapshot.");
}finally{
  await Promise.allSettled(clients.map(c=>c.end()));
  run("pg_ctl",["-D",data,"-m","fast","-w","stop"]);
}
