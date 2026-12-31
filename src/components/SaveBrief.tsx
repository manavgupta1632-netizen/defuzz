import {useRef,useState} from "react";
import {Bookmark} from "lucide-react";
import {address,save,unavailable,type Project,type Snapshot,type StorageKind} from "@/lib/db/projects";

export const configured=!!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export type Loaded={project:Project;snapshot:Snapshot;historical:boolean};

export default function SaveBrief({initial,content}:{initial?:Loaded;content:Omit<Snapshot,"title">}){
  const [project,setProject]=useState(initial?.historical?undefined:initial?.project);
  const [title,setTitle]=useState(initial?.snapshot.title??"");
  const [storage,choose]=useState<StorageKind>(initial?.project.kind??"local");
  const [separate,copy]=useState(false);
  const [message,notify]=useState("");
  const [busy,wait]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const saving=separate?undefined:project;
  const location=saving?.kind??storage;

  async function submit(){
    if(busy) return;
    wait(true);
    try{
      const next=await save(saving??{id:crypto.randomUUID(),kind:location,revision:0},{...content,title});
      setProject(next);
      window.history.replaceState(window.history.state,"",address(next));
      notify("");
      dialog.current?.close();
    }catch(error){
      notify(error instanceof Error && !(error instanceof DOMException)?error.message:unavailable);
    }finally{wait(false)}
  }

  return <>
    <button className="action saveButton" onClick={()=>{copy(false);notify("");dialog.current?.showModal()}}>
      <Bookmark size={16}/>{project?"Save v"+(project.revision+1):"Save brief"}
    </button>
    {project && <a className="version" href={address(project)}>Saved v{project.revision} · History{project.kind==="cloud"?" & questions":""}</a>}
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
