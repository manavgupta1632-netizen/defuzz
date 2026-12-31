import {createContext,useContext,useState} from "react";
import {address,save,type Project,type Version,type Snapshot} from "@/lib/db/projects";
import {compare,kinds,lines,revise,type Sheet} from "@/lib/brief/scope";
import PrivacyPreview from "./PrivacyPreview";

type Props={project:Project;version:Version};
const Baseline=createContext<(Props&{sheet:Sheet})|null>(null);

export default function ScopeReview({project,version}:Props){
  const {draft,outputs,title}=version.snapshot;
  const sheet={brief:draft.edits.brief?.value??outputs.brief,checklist:draft.edits.checklist?.value??outputs.checklist};
  return <Baseline.Provider value={{project,version,sheet}}>
    <section className="desk scopeReview">
      <a className="action" href={address(project,version.revision)}>← {title} · Approved v{version.revision}</a>
      <details className="sealSheet"><summary>Read approved scope</summary>
        <h3>Brief</h3><p>{sheet.brief}</p><h3>Checklist</h3><p>{sheet.checklist}</p>
      </details>
      {version.revision!==project.revision&&<p>Historical comparison only. Open the latest approved version to create a draft.</p>}
    </section>
    <PrivacyPreview followUp sample="Eight instead of five, remove payments, add booking, maybe a blog" isSample={false} reviewer={Decisions}/>
  </Baseline.Provider>;
}

function Decisions({text,back}:{text:string;back:()=>void}){
  const {project,version,sheet}=useContext(Baseline)!;
  const [rows]=useState(()=>compare(sheet,text));
  const [choices,choose]=useState<Record<number,boolean>>({});
  const [busy,setBusy]=useState(false);
  const [error,report]=useState("");
  const source=lines(sheet);
  const accepted=rows.flatMap((_,i)=>choices[i]?[i]:[]);
  const actionable=rows.flatMap((r,i)=>r.kind==="Unclear"||r.kind==="Covered"?[]:[i]);
  const ready=actionable.every(i=>i in choices);
  const next=revise(sheet,text,rows,accepted);
  const latest=version.revision===project.revision;
  async function apply(){
    if(!next||!ready||busy||!latest)return;
    setBusy(true);report("");
    const {snapshot}=version;
    const edits={...snapshot.draft.edits};
    for(const key of ["brief","checklist"] as const){
      if(next[key]!==sheet[key])edits[key]={base:snapshot.outputs[key],value:next[key]};
    }
    const comparison:Snapshot["comparison"]={base:version.revision,message:text,
      rows:rows.map(({kind,quote,start,old},i)=>({kind,quote,start,old,
        decision:kind==="Covered"?"Covered":kind==="Unclear"?"Open":choices[i]?"Accepted":"Rejected"}))};
    try{
      const draft=await save(project,{...snapshot,draft:{...snapshot.draft,edits},comparison});
      location.assign(address(draft,draft.revision));
    }catch(e){report(e instanceof Error?e.message:"Check version history before retrying.");setBusy(false)}
  }
  return <section className="desk scopeReview">
    <p className="label">Scope review · Approved v{version.revision}</p>
    <h1 data-review-start tabIndex={-1}>What changed?</h1>
    <p>Local rules can miss details. Check each quote. Omitted work stays in scope. Clarify uncertain wording before including it.</p>
    <div className="row">{kinds.map(k=><span key={k}>{k} · {rows.filter(r=>r.kind===k).length}</span>)}</div>
    <details><summary>Masked follow-up</summary><p className="sourceText">{text}</p></details>
    {rows.map((row,i)=><article key={i} className="scopeNote">
      <p className="label">{row.kind} · {row.subject}</p>
      <h2>“{row.quote}”</h2>
      {source.filter(l=>row.old.includes(l.id)).map(l=><p key={l.id}><small>v{version.revision} · {l.id}</small> {l.text}</p>)}
      <p>{row.reason}</p>
      {latest&&actionable.includes(i)&&<div className="row">
        {[true,false].map(value=><button key={String(value)} className="action" disabled={busy}
          aria-pressed={choices[i]===value} onClick={()=>choose({...choices,[i]:value})}>{value?"Accept":"Reject"}</button>)}
      </div>}
    </article>)}
    {latest&&actionable.length>0&&<button className="action" disabled={busy} onClick={()=>choose(Object.fromEntries(actionable.map(i=>[i,false])))}>Reject all</button>}
    {next?<article className="sealSheet">
      <h2>Draft preview · v{version.revision+1}</h2>
      <h3>Brief</h3><p>{next.brief}</p><h3>Checklist</h3><p>{next.checklist}</p>
      <p>The masked message and decisions will be saved privately. Review outstanding questions separately and send a fresh approval link.</p>
      {!ready&&<p>Accept or reject each remaining proposal first.</p>}
      <button className="button" disabled={!ready||busy} onClick={apply}>{busy?"Saving…":"Create draft · "+accepted.length+" accepted"}</button>
    </article>:<p role="status">No changes selected. No draft created.</p>}
    {error&&<p role="alert">{error} <a href={address(project)}>Check latest version</a></p>}
    <button className="action" disabled={busy} onClick={back}>Back to masked copy</button>
  </section>;
}
