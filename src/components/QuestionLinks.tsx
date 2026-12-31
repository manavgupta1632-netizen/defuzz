import {useEffect,useState} from "react";
import {manage,questions,type Question} from "@/lib/db/links";
import ReviewReplies from "./ReviewReplies";
import type {Project,Snapshot} from "@/lib/db/projects";

export default function QuestionLinks({project,title,snapshot}:{project:Project;title:string;snapshot:Snapshot}){
  const [list,setList]=useState<Question[]>([]);
  const [selected,select]=useState<string[]>([]);
  const [link,setLink]=useState({active:false,url:""});
  const [note,say]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let current=true;
    Promise.all([questions(project),manage(project,"status")]).then(([q,l])=>{
      if(current){setList(q);setLink(l)}
    }).catch(()=>{if(current)say("Questions unavailable. Reopen the latest version.")});
    return ()=>{current=false};
  },[project]);
  async function change(action:"issue"|"revoke"){
    setBusy(true);
    try{
      setLink(await manage(project,action,selected));
      say(action==="issue"?"Copy this link now. It will not be shown again.":"Link revoked.");
    }catch(e){say(e instanceof Error?e.message:"Try again.")}
    finally{setBusy(false)}
  }
  return <><ReviewReplies project={project} snapshot={snapshot} list={list} again={ids=>{select(ids);setLink({active:false,url:""});say("")}}/><details className="mail">
    <summary>Send questions · saved v{project.revision}</summary>
    <h2>{title}</h2>
    <p>Anyone with this link can see this title and the questions you select, then reply once within seven days. Check for private details. Saving another version cancels the link.</p>
    {list.map(q=><label key={q.id}><input type="checkbox" checked={selected.includes(q.id)}
      onChange={e=>select(e.target.checked?[...selected,q.id]:selected.filter(id=>id!==q.id))}/> {q.body}</label>)}
    {!list.length && !note && <p>No saved questions available.</p>}
    <div className="row">
      {link.active?<button className="action" disabled={busy} onClick={()=>change("revoke")}>Revoke link</button>:
      <button className="button" disabled={busy||!selected.length||selected.length>10} onClick={()=>change("issue")}>Create link ({selected.length}/10)</button>}
      {link.url && <button className="action" onClick={async()=>{
        try{await navigator.clipboard.writeText(link.url);setLink({...link,url:""});say("Link copied.")}
        catch{say("Select and copy the link manually.")}
      }}>Copy link</button>}
    </div>
    {link.url && <input aria-label="Private question link" readOnly value={link.url} onFocus={e=>e.target.select()}/>}
    <p role="status">{note}</p>
  </details></>;
}
