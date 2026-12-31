"use client";

import { useMemo, useRef, useState } from "react";
import { sample } from "@/data/sample";
import { review } from "@/lib/review";
import Evidence from "./Evidence";
import PrivacyPreview from "./PrivacyPreview";
import { Copy } from "lucide-react";

function Output({name,initial}:{name:string;initial:string}){
  const [text,set]=useState(initial);
  const [status,message]=useState("");
  const field=useRef<HTMLTextAreaElement>(null);
  return <section><h2>{name}</h2>
    <textarea ref={field} aria-label={name} value={text} onChange={e=>{set(e.target.value);message("")}}/>
    <button className="action" onClick={async()=>{
      try{await navigator.clipboard.writeText(text);message("Copied")}
      catch{field.current?.select();message("Text selected. Use your device’s Copy command.")}
    }}><Copy size={16}/>Copy {name.toLowerCase()}</button><span role="status">{status}</span></section>
}


export default function Editor({isSample=false}:{isSample?:boolean}){
  return <PrivacyPreview sample={sample} isSample={isSample} reviewer={Review}/>;
}

function briefText(quote:string){
  if (/ nahi chahiye$/i.test(quote)) return "Exclude "+quote.replace(/ nahi chahiye$/i,"");
  return quote.replace(/\s+(?:bhi ho|chahiye)$/i,"");
}

function Review({text,back,original}:{text:string;back:()=>void;original:React.ReactNode}){
 const result=useMemo(()=>review(text),[text]);
 const [hinglish,setHinglish]=useState(false);
 const translated=useMemo(()=>review(text,"hi").questions.join("\n"),[text]);
 const confirmed=result.items.filter(i=>!i.unclear);
 const facts=[...new Set(confirmed.map(i=>i.category+" — "+briefText(i.quote)))];
 return <div className="spread binding">
   <section className="desk">
    <Evidence text={text} items={result.items} original={original}/>
    <a className="mobileJump" href="#draft">Return to draft ↑</a>
    {result.missing.map(name=><p key={name}><strong className="no">Missing</strong> · {name}</p>)}
    <button className="action" onClick={()=>{if(window.confirm("Return to the privacy preview? Output edits will be discarded."))back()}}>Edit preview</button>
   </section>
   <section className="desk" id="draft"><p className="label">Editable draft</p>
    <a className="mobileJump" href="#source">View source and review points ↓</a>
    <Output name="Project brief" initial={[...facts,...result.questions.map(q=>"To be confirmed — "+q)].join("\n")}/>
    <Output name="Checklist" initial={result.checklist.map(quote=>"[ ] "+quote).join("\n")||"To be confirmed"}/>
    <div className="language" role="group" aria-label="Question language">
      <button aria-pressed={!hinglish} onClick={()=>setHinglish(false)}>English</button>
      <button aria-pressed={hinglish} onClick={()=>setHinglish(true)}>Hinglish</button>
    </div>
    <div hidden={hinglish}><Output name="Questions" initial={result.questions.join("\n")}/></div>
    <div hidden={!hinglish}><Output name="Hinglish questions" initial={translated}/></div>
   </section></div>
}
