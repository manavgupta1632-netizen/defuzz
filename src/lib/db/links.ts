import {base,type Project} from "./projects";
import {connection} from "./cloud";

export type Question={id:string;body:string;decision:string};
export type Sheet={title:string;questions:Pick<Question,"id"|"body">[]};
export async function questions(p:Project){
  const {data,error}=await connection().from("questions").select("id,body,decision")
    .eq("project_id",p.id).eq("revision",p.revision).order("priority");
  if(error) throw new Error("Could not load questions.");
  return data as Question[];
}
function hex(bytes:Uint8Array){
  return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
}
export async function secret(action:"status"|"issue"|"revoke"){
  const token=action==="issue"?hex(crypto.getRandomValues(new Uint8Array(32))):"";
  const hash=token?hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))):null;
  return {token,hash};
}
export async function manage(p:Project,action:"status"|"issue"|"revoke",ids?:string[]){
  const {token,hash}=await secret(action);
  const {data,error}=await connection().rpc("question_link",{
    p_id:p.id,p_rev:p.revision,p_action:action,p_hash:hash,p_ids:ids??null
  });
  if(error) throw new Error(error.code==="40001"?"Open the latest version.":"Check the selection and any pending replies.");
  return {active:Boolean(data.active),url:token?location.origin+base+"/c/#"+token:""};
}
