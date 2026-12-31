"use client";

import { useMemo, useRef, useState } from "react";
import { Copy, Download, Printer, Undo2 } from "lucide-react";
import { sample } from "@/data/sample";
import { review } from "@/lib/review";
import { documentSections, empty, generate, markdown, type Correction, type Draft, type Field } from "@/lib/brief/workspace";
import Evidence,{PointEditor} from "./Evidence";
import PrivacyPreview from "./PrivacyPreview";

type OutputProps={
  name:string;value:string;edited:boolean;stale:boolean;
  update:(text:string)=>void;reset:()=>void;
};

function Output({name,value,edited,stale,update,reset}:OutputProps){
  const [status,message]=useState("");
  const field=useRef<HTMLTextAreaElement>(null);
  return <section className="output">
    <h2>{name}</h2>
    {edited && <div className="ownership">Edited by you <button onClick={reset}>Use generated version</button></div>}
    {stale && <p role="alert">Review changed. Your manual draft has been kept. Check it before sharing.</p>}
    <textarea ref={field} aria-label={name} value={value} rows={6} onChange={e=>{update(e.target.value);message("")}}/>
    <button className="action" onClick={async()=>{
      try{await navigator.clipboard.writeText(value);message("Copied")}
      catch{field.current?.select();message("Text selected. Use your device’s Copy command.")}
    }}><Copy size={16}/>Copy {name.toLowerCase()}</button><span role="status">{status}</span>
  </section>;
}

export default function Editor({isSample=false}:{isSample?:boolean}){
  return <PrivacyPreview sample={sample} isSample={isSample} reviewer={Review}/>;
}

function Review({text,back,original}:{text:string;back:()=>void;original:React.ReactNode}){
  const result=useMemo(()=>review(text),[text]);
  const [language,setLanguage]=useState<"en"|"hi">("en");
  const [history,setHistory]=useState<Draft[]>([empty]);
  const draft=history.at(-1)!;
  const generated=useMemo(()=>generate(result.items,draft.changes),[result,draft.changes]);
  const sections=documentSections(draft,generated.outputs,language);

  function commit(next:Draft){
    setHistory(list=>[...list.slice(-49),next]);
  }
  function correct(key:string,value:Correction){
    commit({...draft,changes:{...draft.changes,[key]:value}});
  }
  function output(key:Field,name:string){
    const base=generated.outputs[key];
    const manual=draft.edits[key];
    return <Output key={key} name={name} value={manual?.value??base}
      edited={!!manual} stale={!!manual && manual.base!==base}
      update={value=>commit({...draft,edits:{...draft.edits,[key]:{base:manual?.base??base,value}}})}
      reset={()=>commit({...draft,edits:{...draft.edits,[key]:undefined}})}/>;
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
      <nav className="toolbar" aria-label="Draft actions">
        <button className="action" disabled={history.length===1} onClick={()=>setHistory(list=>list.slice(0,-1))}><Undo2 size={16}/>Undo</button>
        <button className="action" onClick={download}><Download size={16}/>Markdown</button>
        <button className="action" onClick={()=>window.print()}><Printer size={16}/>Print / PDF</button>
      </nav>
      <div className="spread binding">
        <section className="desk">
          <Evidence text={text} items={result.items} original={original} changes={draft.changes} change={correct}/>
          <h2>Open decisions</h2>
          {generated.missing.length===0 && <p>No missing fields detected.</p>}
          {generated.missing.map(name=><div className="gap" key={name}>
            <strong className="no">Missing</strong> · {name}
            <PointEditor name={name} save={value=>correct("gap:"+name,value)}/>
          </div>)}
          {generated.added.map(({category,value})=><div className="gap" key={category}>
            <strong className="owner">Added by you</strong> · {category} — {value}
            <PointEditor name={category} initial={value} save={edit=>correct("gap:"+category,edit)}/>
          </div>)}
          <a className="mobileJump" href="#draft">Return to draft ↑</a>
          <button className="action" onClick={()=>{if(window.confirm("Return to the privacy preview? Output edits will be discarded."))back()}}>Edit preview</button>
        </section>
        <section className="desk" id="draft">
          <p className="label">Editable draft</p>
          <a className="mobileJump" href="#source">View source and review points ↓</a>
          <p>Changes stay in this tab. Check your edits for private details before copying or exporting.</p>
          {output("brief","Project brief")}
          {output("checklist","Checklist")}
          <div className="language" role="group" aria-label="Question language">
            <button aria-pressed={language==="en"} onClick={()=>setLanguage("en")}>English</button>
            <button aria-pressed={language==="hi"} onClick={()=>setLanguage("hi")}>Hinglish</button>
          </div>
          {output(language,language==="en"?"Questions":"Hinglish questions")}
        </section>
      </div>
    </div>
    <article className="printDraft">
      <h1>Defuzz</h1>
      {sections.map(s=><section key={s.name}><h2>{s.name}</h2>{s.edited&&<small>Edited by you</small>}<div>{s.text}</div></section>)}
    </article>
  </>;
}
