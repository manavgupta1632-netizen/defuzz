import {useEffect,useRef,useState} from "react";
import {Stamp} from "lucide-react";
import {connection} from "@/lib/db/cloud";
import {base} from "@/lib/db/projects";
import {secret} from "@/lib/db/links";
import type {Loaded} from "./SaveBrief";
import SignoffSheet,{type Scope} from "./SignoffSheet";

type Receipt={at:string;outcome:"approved"|"changes";name:string|null;note:string|null;scope:Scope};
type Report={state:string;latest:number;expires:string|null;scope:Scope;history:Receipt[]};
type Props={record:Loaded;dirty:boolean;onState:(state:string)=>void};

export default function SignoffPanel({record,dirty,onState}:Props){
  const {project,revision}=record;
  const [report,setReport]=useState<Report>();
  const [url,setUrl]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,say]=useState("");
  const [failed,fail]=useState(false);
  const [retry,refresh]=useState(0);
  const generation=useRef(0);
  useEffect(()=>{
    let running=false,live=true;
    const current=++generation.current;
    async function load(){
      if(running||document.hidden||busy)return;
      running=true;
      const {data,error}=await connection().rpc("signoff_link",{p_id:project.id,p_rev:revision,p_action:"status"})
        .abortSignal(AbortSignal.timeout(15000));
      running=false;
      if(!live||generation.current!==current)return;
      fail(!!error);
      if(error)return;
      setReport(data);onState(data.state);
      if(!data.expires){
        setUrl("");
        say(previous=>previous.startsWith("Copy the private")||previous==="Approval link copied."?"":previous);
      }
    }
    void load();
    const timer=setInterval(load,10000);
    document.addEventListener("visibilitychange",load);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",load)};
  },[project.id,revision,onState,busy,retry]);

  async function change(action:"issue"|"revoke"){
    if(busy)return;
    generation.current++;
    setBusy(true);say("");
    try{
      const {hash,token}=await secret(action);
      const {data,error}=await connection().rpc("signoff_link",{
        p_id:project.id,p_rev:revision,p_action:action,p_hash:hash
      }).abortSignal(AbortSignal.timeout(20000));
      if(error){
        say(error.message==="Limit reached"?"Too many links. Try again in an hour.":"Check the latest version and finish any open question review.");
        return;
      }
      setReport(data);onState(data.state);
      setUrl(token?location.origin+base+"/s/#"+token:"");
      say(token?"Copy the private link now. It cannot be retrieved later.":"Approval link revoked.");
    }catch{say("Could not confirm the link status. Refresh before retrying.")}
    finally{setBusy(false)}
  }
  if(!report)return failed?<p className="mail">Sign-off unavailable. <button className="action" onClick={()=>refresh(n=>n+1)}>Retry</button></p>:<p role="status">Checking sign-off…</p>;
  const locked=report.state==="approved";
  const active=!!report.expires;
  const latest=report.latest===revision;
  const receipt=report.history.find(r=>r.outcome==="approved");
  const title=locked?"Approved":active?"Awaiting approval":report.history.length?"Changes requested":"Preview for approval";
  return <details className="mail sealPanel" open={locked||active||!!notice||report.history.length>0}>
    <summary><Stamp size={19}/>{title} · v{revision}</summary>
    <SignoffSheet scope={receipt?.scope??report.scope}/>
    {report.history.map((r,i)=><div className="decision" key={i}>
      <strong>{r.outcome==="approved"?"Approved by "+r.name+" · identity unverified":"Changes requested"}</strong>
      <time dateTime={r.at}>{new Date(r.at).toLocaleString()}</time>
      {r.note&&<p>{r.note}</p>}
    </div>)}
    {failed && <p role="alert">Status unavailable. Retrying…</p>}
    {!latest && <p>This version has been superseded.</p>}
    {latest&&!locked&&<>
      <p>Anyone holding this link can record one decision within seven days. Review all wording above. The client sees only this saved scope. A new save cancels the link.</p>
      {dirty&&<p className="notice">Save your edits before sharing.</p>}
      {active&&<p>Expires {new Date(report.expires!).toLocaleString()}</p>}
      {report.state==="awaiting_answers"&&<p>Finish the question review or revoke its link before sign-off.</p>}
      <div className="row">
        {active?<button className="action" disabled={busy} onClick={()=>change("revoke")}>Revoke approval link</button>:
          <button className="button" disabled={dirty||failed||busy||report.state!=="draft"} onClick={()=>change("issue")}>Create approval link</button>}
        {url&&<button className="action" onClick={async()=>{
          try{await navigator.clipboard.writeText(url);setUrl("");say("Approval link copied.")}
          catch{say("Select and copy the link manually.")}
        }}>Copy approval link</button>}
      </div>
      {url&&<input readOnly aria-label="Private approval link" value={url} onFocus={e=>e.target.select()}/>}
      <p role="status">{notice}</p>
    </>}
  </details>;
}
