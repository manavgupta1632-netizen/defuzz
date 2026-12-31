"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Copy, Download, Printer, Undo2 } from "lucide-react";
import { sample } from "@/data/sample";
import { review } from "@/lib/review";
import { documentSections, empty, generate, markdown, type Correction, type Draft, type Field } from "@/lib/brief/workspace";
import Evidence,{PointEditor} from "./Evidence";
import SaveBrief,{type Loaded} from "./SaveBrief";
import dynamic from "next/dynamic";
import {address} from "@/lib/db/projects";
import PrivacyPreview from "./PrivacyPreview";
import Readiness from "./Readiness";

const QuestionLinks=dynamic(()=>import("./QuestionLinks"));
const SignoffPanel=dynamic(()=>import("./SignoffPanel"));

function CopyControl({name,value}:{name:string;value:string}){
  const [message,setMessage]=useState("");
  const [fallback,select]=useState(false);
  const manual=useRef<HTMLTextAreaElement>(null);
  async function copy(){
    try{
      await navigator.clipboard.writeText(value);
      select(false);
      setMessage("Copied");
    }catch{
      select(true);
      setMessage("Text selected. Use your device’s Copy command.");
      requestAnimationFrame(()=>{manual.current?.focus();manual.current?.select()});
    }
  }
  return <div className="copy">
    <button className="action" onClick={copy} disabled={!value.trim()}><Copy size={16}/>Copy {name}</button>
    <span role="status">{message}</span>
    {fallback && <textarea readOnly aria-label={"Manual copy of "+name} ref={manual} value={value}/>}
  </div>;
}
export default function Editor({isSample=false}:{isSample?:boolean}){
  return <PrivacyPreview sample={sample} isSample={isSample} reviewer={Review}/>;
}

export function Review({text,back,original,initial}:{text:string;back?:()=>void;original:React.ReactNode;initial?:Loaded}){
  const [record,setRecord]=useState(initial);
  const [fork,setFork]=useState(false);
  const version=record?.versions.find(v=>v.revision===record.revision);
  const locked=version?.state==="approved";
  const updateState=useCallback((state:string)=>{
    setRecord(old=>{
      if(!old || old.versions.find(v=>v.revision===old.revision)?.state===state)return old;
      return {...old,versions:old.versions.map(v=>v.revision===old.revision?{...v,state}:v)};
    });
  },[]);
  const items=useMemo(()=>initial?.snapshot.items??review(text).items,[initial,text]);
  const [language,setLanguage]=useState<"en"|"hi">(initial?.snapshot.language??"en");
  const [history,setHistory]=useState<Draft[]>([initial?.snapshot.draft??empty]);
  const draft=history.at(-1)!;
  const generated=useMemo(()=>{
    const current=generate(items,draft.changes,draft.excluded);
    const saved=initial?.snapshot;
    return saved && draft.changes===saved.draft.changes && draft.excluded===saved.draft.excluded
      ? {...current,outputs:saved.outputs,pending:saved.pending}:current;
  },[items,draft.changes,draft.excluded,initial]);
  const [expanded,expand]=useState(initial?.snapshot.expanded??false);
  const dirty=record && (record.snapshot.draft!==draft || record.snapshot.language!==language || record.snapshot.expanded!==expanded);
  const more=language==="en"?"enMore":"hiMore";
  const hasMore=!!generated.outputs[more] || !!draft.edits[more];
  const sections=documentSections(draft,generated.outputs,language,expanded);
  const [typing,setTyping]=useState<Field|null>(null);

  function commit(next:Draft,field?:Field){
    const grouped=field && typing===field;
    setTyping(field??null);
    setHistory(list=>[...(grouped?list.slice(0,-1):list.slice(-49)),next]);
  }
  function correct(key:string,value:Correction){
    commit({...draft,changes:{...draft.changes,[key]:value}});
  }
  function output(key:Field,name:string){
    const base=generated.outputs[key];
    const manual=draft.edits[key];
    return <section className="output" key={key} id={"section-"+key}>
      <h2>{name}</h2>
      {manual && <div className="ownership">Edited by you
        <button onClick={()=>commit({...draft,edits:{...draft.edits,[key]:undefined}})}>Use generated version</button>
      </div>}
      {manual && manual.base!==base && <p role="alert">Review changed. Your manual draft has been kept. Check it before sharing.</p>}
      <textarea aria-label={name} rows={key==="brief"?9:5} value={manual?.value??base}
        placeholder={key==="brief"||key==="checklist"?"To be confirmed":"No open questions"}
        onBlur={()=>{setTyping(null)}}
        onChange={event=>commit({...draft,edits:{...draft.edits,[key]:{base:manual?.base??base,value:event.target.value}}},key)}/>
    </section>;
  }
  function download(){
    const url=URL.createObjectURL(new Blob([markdown(sections)],{type:"text/markdown;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;
    link.download="defuzz-brief.md";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  return <>
    <div className="workspace">
      <Readiness report={generated.report} change={locked&&!fork?undefined:excluded=>commit({...draft,excluded})}/>
      {record && <>
        <details className="versions" key={record.project.id}>
          <summary>{record.snapshot.title} · Version {record.revision} · Version history</summary>
          {record.versions.map(v=><a className="action" key={v.revision} href={address(record.project,v.revision)}
            onClick={event=>{
              if(dirty && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
                !confirm("Open the saved version and discard unsaved changes?"))event.preventDefault();
            }}>
            Version {v.revision} · {v.state} · {new Date(v.created).toLocaleString()}
          </a>)}
        </details>
        {record.snapshot.comparison&&<details className="mail sealPanel">
          <summary>Scope decisions · from v{record.snapshot.comparison.base}</summary>
          <a className="action" href={address(record.project,record.snapshot.comparison.base)}>View original approval</a>
          <p>{record.snapshot.comparison.message}</p>
          {record.snapshot.comparison.rows.map((r,i)=><p key={i}><strong>{r.kind} · {r.decision}</strong> “{r.quote}” {r.old.join(", ")}</p>)}
        </details>}
        {record.project.kind==="cloud" &&
          <SignoffPanel key={"approval:"+record.project.id+":"+record.revision} record={record} dirty={!!dirty} onState={updateState}/>}
        {record.historical && !locked && <p>Viewing a snapshot. Saving your edits creates a separate brief.</p>}
        {locked && <div className="mail">
          <strong>Approved version {record.revision} is locked.</strong>
          {!dirty&&!fork&&<p><a className="action" href={address(record.project,record.revision)+"&changes=1"}>Compare a follow-up</a></p>}
          {!record.historical && !fork && <>
            {dirty&&<p>Your unsaved edits are still available in the draft.</p>}
            <button className="button" onClick={()=>setFork(true)}>Start a new draft</button>
          </>}
          {fork && <p>Editing a new draft. Saving creates version {record.revision+1}.</p>}
        </div>}
        {!record.historical && !locked && version?.state!=="awaiting_signoff" && record.project.kind==="cloud" &&
          <QuestionLinks key={"questions:"+record.project.id+":"+record.revision} snapshot={record.snapshot}
            project={record.project} title={record.snapshot.title}/>}
      </>}
      {(!locked||fork)&&<>
      <nav className="toolbar" aria-label="Draft actions">
        <button className="action" disabled={history.length===1} onClick={()=>setHistory(list=>list.slice(0,-1))}><Undo2 size={16}/>Undo</button>
        <button className="action" onClick={download}><Download size={16}/>Markdown</button>
        <button className="action" onClick={()=>window.print()}><Printer size={16}/>Print / PDF</button>
        {dirty && <span role="status" className="notice">Unsaved changes</span>}
        <SaveBrief initial={record} onSaved={next=>{setFork(false);setRecord(next)}} content={{text,items,draft,language,expanded,outputs:generated.outputs,pending:generated.pending,responses:initial?.snapshot.responses}}/>
      </nav>
      <div className="spread binding">
        <section className="desk">
          {initial?.snapshot.responses?.map(r=><blockquote key={r.id}><strong>Client reply · {r.question}</strong><p>{r.answer}</p></blockquote>)}
          <Evidence text={text} items={items} original={original} changes={draft.changes} change={correct}/>
          <h2>Open decisions</h2>
          {generated.missing.length===0 && <p>No missing fields detected.</p>}
          {generated.missing.map(name=><div className="gap" key={name}>
            <strong className="no">Missing</strong> · {name}
            <PointEditor name={name} save={value=>correct("gap:"+name,value)}/>
          </div>)}
          {generated.added.map(({category,value})=><div className="gap" key={category}>
            <strong className="owner">{draft.changes["gap:"+category]?.replyId?"Client reply":"Added by you"}</strong> · {category} — {value}
            <PointEditor name={category} initial={value} save={edit=>correct("gap:"+category,edit)}/>
          </div>)}
          <a className="mobileJump" href="#draft">Return to draft ↑</a>
          {back && <button className="action" onClick={()=>{if(window.confirm("Return to the privacy preview? Output edits will be discarded."))back()}}>Edit preview</button>}
        </section>
        <section className="desk" id="draft">
          <p className="label">Editable draft</p>
          <a className="mobileJump" href="#source">View source and review points ↓</a>
          <p>Save explicitly to keep your changes. Check your edits for private details before copying or exporting.</p>
          <div className="indexLinks"><a href="#section-brief">Brief</a><a href="#section-checklist">Checklist</a><a href="#questions">Questions</a></div>
          {output("brief","Project brief")}
          <CopyControl key={"b"+sections[0].text} name="project brief" value={sections[0].text}/>
          {output("checklist","Checklist")}
          <CopyControl key={"c"+sections[1].text} name="checklist" value={sections[1].text}/>
          <div id="questions" className="language" role="group" aria-label="Question language">
            <button aria-pressed={language==="en"} onClick={()=>setLanguage("en")}>English</button>
            <button aria-pressed={language==="hi"} onClick={()=>setLanguage("hi")}>Hinglish</button>
          </div>
          {output(language,language==="en"?"Questions":"Hinglish questions")}
          {hasMore && <button className="action adjust" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
            {expanded?"Show top five":"Show remaining questions"}
          </button>}
          {hasMore && expanded && output(more,"Additional questions")}
          {hasMore && <small>Only the visible question groups are copied and exported.</small>}
          <CopyControl key={"q"+sections[2].text} name="questions" value={sections[2].text==="No open questions"?"":sections[2].text}/>
        </section>
      </div>
      </>}
    </div>
    <article className="printDraft">
      <h1>Defuzz</h1>
      {sections.map(s=><section key={s.name}><h2>{s.name}</h2>{s.edited&&<small>Edited by you</small>}<div>{s.text}</div></section>)}
    </article>
  </>;
}
