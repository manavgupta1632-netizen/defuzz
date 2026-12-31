// Opt in with node --env-file=.env.local tests/hosted-signoff.mjs after applying CP07.
// Check the public RPC exists before creating any synthetic data.
import assert from "node:assert/strict";
import {createHash,randomBytes,randomUUID} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
const {NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_ANON_KEY:key}=process.env;
const connect=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const owner=connect(),client=connect(),other=connect();
const token=()=>randomBytes(32).toString("hex");
const read=p_token=>client.rpc("read_signoff",{p_token});
const probe=await read(token());
if(probe.error)throw new Error("Sign-off RPC unavailable ("+probe.error.code+"). Check migration and grants.");
assert.equal(probe.data,null);
const login=await owner.auth.signInAnonymously();
assert.equal(login.error,null);
const id=randomUUID(),p_owner=login.data.user.id;
let revision=0;
const snapshot={title:"QA sign-off",text:"Private test source",items:[],draft:{changes:{},edits:{}},
  outputs:{brief:"Five pages",checklist:"Deliver site"},pending:["Budget"]};
const save=async brief=>{
  const r=await owner.rpc("save_brief",{p_id:id,p_owner,p_revision:revision,p_snapshot:{...snapshot,outputs:{...snapshot.outputs,brief}}});
  assert.equal(r.error,null);revision=r.data;
};
const issue=async()=>{
  const t=token();
  const {error}=await owner.rpc("signoff_link",{p_id:id,p_rev:revision,p_action:"issue",
    p_hash:createHash("sha256").update(t).digest("hex")});
  assert.equal(error,null);
  return t;
};
const approve=(db,p_token)=>db.rpc("decide_signoff",{p_token,p_outcome:"approved",p_value:"Synthetic reviewer"});
try{
  await save("Five pages");
  const first=await issue();
  const scope={title:snapshot.title,revision,brief:"Five pages",checklist:"Deliver site",pending:["Budget"]};
  assert.deepEqual((await read(first)).data,scope);
  const changes=await client.rpc("decide_signoff",{p_token:first,p_outcome:"changes",p_value:"Check wording"});
  assert.equal(changes.data,true);
  assert.equal((await approve(other,first)).error?.message,"Unavailable");
  const t=await issue();
  const outcomes=await Promise.all([approve(client,t),approve(other,t)]);
  assert.equal(outcomes.filter(r=>r.data===true).length,1);
  assert.equal(outcomes.filter(r=>r.error?.message==="Unavailable").length,1);
  await save("Seven pages");
  const history=await owner.rpc("signoff_link",{p_id:id,p_rev:1,p_action:"status"});
  assert.equal(history.data?.state,"approved");
  assert.deepEqual(history.data.history[0].scope,scope);
  const old=await issue();
  await save("Eight pages");
  assert.equal((await approve(client,old)).error?.message,"Unavailable");
}finally{
  if(revision)assert.equal((await owner.rpc("delete_brief",{p_id:id,p_owner,p_revision:revision})).data,true);
}
console.log("Hosted Q19 passed. Synthetic project deleted.");
