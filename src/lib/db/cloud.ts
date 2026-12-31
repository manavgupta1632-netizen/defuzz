import {createClient} from "@supabase/supabase-js";
import {base,conflict,unavailable,validated,type Project,type ShelfEntry,type Snapshot} from "./projects";

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const client=url && key ? createClient(url,key,{auth:{flowType:"pkce"}}):null;
const redirectTo=()=>window.location.origin+base+"/app/";
export function connection(){
  if(!client) throw new Error(unavailable);
  return client;
}

export async function account(create=false){
  const db=connection();
  const session=await db.auth.getSession();
  if(session.error) throw new Error(unavailable);
  if(!session.data.session && create){
    const {data,error}=await db.auth.signInAnonymously();
    if(error || !data.user) throw new Error("Guest sign-in unavailable. Save a browser copy instead.");
    return data.user;
  }
  if(!session.data.session) return null;
  const {data,error}=await db.auth.getUser();
  if(error) throw new Error("Session unavailable. Reconnect before opening cloud briefs.");
  return data.user;
}

export async function google(){
  const db=connection();
  const user=await account();
  // Linking preserves the guest UUID. Never replace an anonymous session on error.
  const options={provider:"google" as const,options:{redirectTo:redirectTo()}};
  const {error}=user?.is_anonymous?await db.auth.linkIdentity(options):await db.auth.signInWithOAuth(options);
  if(error) throw new Error("Google connection failed. Your current session has been kept.");
}
export async function logout(){
  if((await account())?.is_anonymous) throw new Error("Link an account before leaving your guest session.");
  const {error}=await connection().auth.signOut({scope:"local"});
  if(error) throw new Error(unavailable);
}

export async function cloudList():Promise<ShelfEntry[]>{
  const {data,error}=await connection().from("projects").select("id,title,active_revision,updated_at,owner_id");
  if(error) throw new Error(unavailable);
  return data.map(row=>({id:row.id,title:row.title,revision:row.active_revision,updated:row.updated_at,owner:row.owner_id,kind:"cloud"}));
}
export async function cloudLoad(project:Project){
  const entry=(await cloudList()).find(p=>p.id===project.id);
  if(!entry) throw new Error("Brief unavailable for this account.");
  const {data,error}=await connection().from("brief_versions").select("revision,created_at,state,snapshot")
    .eq("project_id",project.id).order("revision",{ascending:false});
  if(error || data[0]?.revision!==entry.revision) throw new Error(conflict);
  return {...entry,versions:data.map(row=>({revision:row.revision,created:row.created_at,state:row.state,snapshot:row.snapshot}))};
}

export function projected(snapshot:Snapshot){
  const questions=snapshot && ([snapshot.language,snapshot.language==="en"?"enMore":"hiMore"] as const)
    .flatMap((field,group)=>{
      const edit=snapshot.draft.edits[field];
      return (edit?.value??snapshot.outputs[field]).split("\n").map((body,index)=>({
        body,decision:edit?"manual":snapshot.pending[group*5+index]??"manual"
      })).filter(q=>q.body.trim());
    });
  return {...snapshot,questions};
}
// JSONB reorders keys, including the free-form correction map.
function canonical(snapshot:Snapshot){
  return JSON.stringify(snapshot,(_,v)=>v && typeof v==="object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
async function write(project:Project,snapshot?:Snapshot){
  const user=await account(project.revision===0);
  if(!user || (project.owner && project.owner!==user.id)) throw new Error("The active account changed. Reopen the project.");
  const {data,error}=await connection().rpc(snapshot?"save_brief":"delete_brief",{
    p_id:project.id,p_revision:project.revision,p_owner:user.id,...(snapshot?{p_snapshot:projected(snapshot)}:{})
  });
  if(error?.message==="Review pending replies first") throw new Error("Review pending replies first. Save a separate copy to keep your edits.");
  if(error?.code==="40001" && snapshot && project.revision===0){
    const stored=await cloudLoad(project);
    const version=stored.versions[0];
    if(stored.owner===user.id && stored.revision===1 && version.state==="draft" &&
      canonical(validated(version.snapshot))===canonical(snapshot)){
      return {...project,revision:1,owner:user.id};
    }
    throw new Error("The earlier save exists with different content. Check My briefs before continuing.");
  }
  if(error) throw new Error(error.code==="40001"?conflict:unavailable);
  return {...project,revision:Number(data),owner:user.id};
}
export const cloudSave=(p:Project,s:Snapshot)=>write(p,s);
export const cloudRemove=async(p:Project)=>{await write(p)};
