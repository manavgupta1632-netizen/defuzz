"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { sample } from "@/data/sample";
import { review } from "@/lib/review";
import { ArrowRight, Copy } from "lucide-react";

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

const subscribe = () => () => {};
export default function Editor({isSample=false}:{isSample?:boolean}){
 const interactive = useSyncExternalStore(subscribe, () => true, () => false);

 const [text,set]=useState(isSample?sample:"");
 const [ready,show]=useState(false);
 const result=review(ready?text:"");
 const confirmed=result.items.filter(i=>!i.unclear);
 const facts=confirmed.map(i=>i.category+" — "+i.quote);
 return !ready?<section className="desk">
   <p className="label">{text===sample?"Sample request":"New brief"}</p>
   <h1>What did your client say?</h1>
   <p>Paste one request. This preview uses local rules and keeps your text in memory only.</p>
   <textarea disabled={!interactive} aria-label="Client request" placeholder="Paste a client email or chat message…" maxLength={8000} rows={8} value={text} onChange={e=>set(e.target.value)}/>
   <p>{text.length} / 8,000</p>
   <div className="row"><button className="button" disabled={!interactive || !text.trim()} onClick={()=>show(true)}>Review request <ArrowRight size={17}/></button>
   {!text&&<button className="action" disabled={!interactive} onClick={()=>set(sample)}>Use sample</button>}</div>
 </section>:<div className="spread" style={{alignItems:"start",width:"100%"}}>
   <section className="desk">
    <p className="label">{text===sample?"Sample":"Original request"}</p>
    <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{result.items.map((item,i)=><span key={item.start}>{text.slice(i?result.items[i-1].start+result.items[i-1].quote.length:0,item.start)}<mark className={item.unclear?"":"green"}>{item.quote}</mark></span>)}{text.slice(result.items.length?result.items.at(-1)!.start+result.items.at(-1)!.quote.length:0)}</p>
    <h2>Review</h2>
    <p>Check each match. This early ruleset can miss or misread wording. Copy your edits before leaving.</p>
    {result.items.map(item=><p key={item.start} style={{overflowWrap:"anywhere"}}><strong className={item.unclear?"maybe":"yes"}>{item.unclear?"Unclear":"Confirmed"}</strong> · {item.category} — “{item.quote}”</p>)}
    {result.missing.map(name=><p key={name}><strong className="no">Missing</strong> · {name}</p>)}
    <button className="action" onClick={()=>{if(window.confirm("Return to the request? Output edits will be discarded."))show(false)}}>Edit original request</button>
   </section>
   <section className="desk"><p className="label">Editable draft</p>
    <Output name="Project brief" initial={[...facts,...result.questions.map(q=>"To be confirmed — "+q)].join("\n")}/>
    <Output name="Checklist" initial={confirmed.filter(i=>["Deliverable","Features","Pages"].includes(i.category)).map(i=>"[ ] "+i.quote).join("\n")||"To be confirmed"}/>
    <Output name="Questions" initial={result.questions.join("\n")}/>
   </section></div>
}
