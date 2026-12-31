import {useRef,useState} from "react";
import {Bookmark} from "lucide-react";
import {address,save,unavailable,type Project,type Snapshot,type StorageKind,type Version} from "@/lib/db/projects";

export const configured=!!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export type Loaded={project:Project;snapshot:Snapshot;historical:boolean;revision:number;versions:Version[]};

export default function SaveBrief({initial,content,onSaved}:{initial?:Loaded;content:Omit<Snapshot,"title">;onSaved:(record:Loaded)=>void}){
  const project=initial?.historical?undefined:initial?.project;
  const [title,setTitle]=useState(initial?.snapshot.title??"");
  const [storage,choose]=useState<StorageKind>(initial?.project.kind??"local");
  const [separate,copy]=useState(false);
  const [message,notify]=useState("");
  const [busy,wait]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const pendingCloudId=useRef<string|null>(null);
  const saving=separate?undefined:project;
  const location=saving?.kind??storage;

  async function submit(){
    if(busy) return;
    wait(true);
    try{
      const snapshot={...content,title:title.trim()};
      // A dropped response may hide a committed insert. Retry that ID only.
      const target=saving??{id:location==="cloud"?(pendingCloudId.current??=crypto.randomUUID()):crypto.randomUUID(),kind:location,revision:0};
      const next=await save(target,snapshot);
      if(!saving&&location==="cloud")pendingCloudId.current=null;
      const version={revision:next.revision,created:new Date().toISOString(),state:"draft",snapshot};
      onSaved({project:next,snapshot,historical:false,revision:next.revision,
        versions:[version,...(saving?initial?.versions??[]:[])]});
      choose(next.kind);
      window.history.replaceState(window.history.state,"",address(next));
      notify("");
      dialog.current?.close();
    }catch(error){
      notify(error instanceof Error && !(error instanceof DOMException)?error.message:unavailable);
    }finally{wait(false)}
  }

  return <>
    <button className="action saveButton" onClick={()=>{copy(false);notify("");if(initial)setTitle(initial.snapshot.title);dialog.current?.showModal()}}>
      <Bookmark size={16}/>{project?"Save v"+(project.revision+1):"Save brief"}
    </button>
    {project && <button className="action version" onClick={()=>{
      const historyPanel=document.querySelector<HTMLDetailsElement>("details.versions");
      if(historyPanel){historyPanel.open=true;historyPanel.querySelector("summary")?.focus();historyPanel.scrollIntoView({block:"center"})}
    }}>Saved v{project.revision} · History{project.kind==="cloud"?" & questions":""}</button>}
    <dialog ref={dialog} className="saveDialog" aria-label="Save a brief" onCancel={event=>{if(busy)event.preventDefault()}}>
      <form onSubmit={e=>{e.preventDefault();void submit()}}>
        <p className="label">My briefs</p>
        <h2>{saving?"Save a new version":"Save a brief"}</h2>
        <label>Brief title<input required maxLength={100} autoComplete="off" value={title} placeholder="Bakery website" onChange={e=>setTitle(e.target.value)}/></label>
        {project && <label><input type="checkbox" checked={separate} onChange={e=>copy(e.target.checked)}/> Save a separate copy</label>}
        {configured && !saving && <label>Storage<select value={storage} onChange={e=>choose(e.target.value as StorageKind)}>
          <option value="local">This browser</option><option value="cloud">Supabase cloud</option>
        </select></label>}
        <p>{location==="local"?"Anyone using this browser profile can open these briefs. Clearing site data removes them.":"Stored in Supabase. Guest access depends on this browser session. Link Google from My briefs before clearing site data."}</p>
        <p>Saving keeps the title, reviewed copy, evidence and all edits, including hidden questions. The unmasked original and undo history stay out. Check for private details first.</p>
        {message && <p className="notice" role="alert">{message}</p>}
        <div className="row"><button disabled={busy||!title.trim()} className="button">{busy?"Saving…":location==="local"?"Save in this browser":"Save to cloud"}</button>
        <button type="button" className="action" disabled={busy} onClick={()=>dialog.current?.close()}>Cancel</button></div>
      </form>
    </dialog>
  </>;
}
