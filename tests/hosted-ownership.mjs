// Explicit opt-in. Uses two new temporary guest sessions and synthetic data only.
import {createClient} from "@supabase/supabase-js";
import assert from "node:assert/strict";
const {NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_ANON_KEY:key}=process.env;
async function guest(){
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.auth.signInAnonymously();
  if(error) throw new Error(error.message);
  return {db,owner:data.user.id};
}
const a=await guest(),b=await guest();
const id=crypto.randomUUID();
const snapshot={title:"Synthetic ownership test",text:"website",draft:{changes:{},edits:{}},
  items:[{category:"Deliverable",quote:"website",start:0,end:7,status:"Confirmed",reason:"explicit"}],
  questions:[{decision:"Pages",body:"Which pages?"}]};
const args={p_id:id,p_owner:a.owner,p_revision:1};
const result=await a.db.rpc("save_brief",{...args,p_revision:0,p_snapshot:snapshot});
assert.equal(result.error,null);
try{
  for(const table of ["projects","messages","items","questions","evidence","brief_versions"]){
    const read=db=>db.from(table).select("*").eq(table==="projects"?"id":"project_id",id);
    assert.equal((await read(a.db)).data?.length,1);
    assert.deepEqual((await read(b.db)).data,[]);
  }
  const patch=await b.db.from("projects").update({title:"Denied"}).eq("id",id);
  assert.equal(patch.error?.code,"42501");
  for(const owner of [a.owner,b.owner]){
    const request={...args,p_owner:owner};
    const denied=owner===a.owner?"P0001":"40001";
    assert.equal((await b.db.rpc("save_brief",{...request,p_snapshot:snapshot})).error?.code,denied);
    assert.equal((await b.db.rpc("delete_brief",request)).error?.code,denied);
  }
  assert.equal((await a.db.from("projects").select("title").eq("id",id).single()).data?.title,snapshot.title);
}finally{
  assert.equal((await a.db.rpc("delete_brief",args)).data,true);
}
assert.deepEqual((await a.db.from("brief_versions").select("*").eq("project_id",id)).data,[]);
console.log("Q12 hosted ownership checks passed");
