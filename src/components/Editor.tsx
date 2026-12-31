"use client";

import { useMemo, useRef, useState } from "react";
import { sample } from "@/data/sample";
import { review } from "@/lib/review";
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

function Review({text,back}:{text:string;back:()=>void}){
 const result=useMemo(()=>review(text),[text]);
 const [hinglish,setHinglish]=useState(false);
 const translated=useMemo(()=>review(text,"hi").questions.join("\n"),[text]);
 const confirmed=result.items.filter(i=>!i.unclear);
 const facts=[...new Set(confirmed.map(i=>i.category+" — "+briefText(i.quote)))];
 return <div className="spread binding">
   <section className="desk">
    <p className="label">Reviewed copy</p>
    <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{result.items.map((item,i)=><span key={item.start}>{text.slice(i?result.items[i-1].end:0,item.start)}<mark className={item.unclear?"":"green"}>{item.quote}</mark></span>)}{text.slice(result.items.at(-1)?.end ?? 0)}</p>
    <h2>Review</h2>
    <p>Check each match against the highlighted words. Local rules may miss details. Copy your edits before leaving.</p>
    {result.items.map(item=><p key={item.start} style={{overflowWrap:"anywhere"}}><strong className={item.unclear?"maybe":"yes"}>{item.status}</strong> · {item.category} — “{item.quote}”{item.reason && <small className="reason">{item.reason}</small>}</p>)}
    {result.missing.map(name=><p key={name}><strong className="no">Missing</strong> · {name}</p>)}
    <button className="action" onClick={()=>{if(window.confirm("Return to the privacy preview? Output edits will be discarded."))back()}}>Edit preview</button>
   </section>
   <section className="desk"><p className="label">Editable draft</p>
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
