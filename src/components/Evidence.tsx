import {useState, type ReactNode} from "react";
import {ArrowUpLeft, Quote} from "lucide-react";
import type {review} from "@/lib/review";

type Items=ReturnType<typeof review>["items"];

function jump(id:string){
  const node=document.getElementById(id);
  node?.focus({preventScroll:true});
  node?.scrollIntoView({block:"center"});
}

export default function Evidence({text,items,original,children}:{
  text:string;items:Items;original:ReactNode;children?:ReactNode;
}){
  const [active,select]=useState<number|null>(null);
  return <>
    <p className="label" id="source" tabIndex={-1}>Reviewed copy</p>
    <p className="sourceText">{items.map((item,i)=><span key={item.start}>{text.slice(i?items[i-1].end:0,item.start)}<mark
      id={"quote-"+item.start} tabIndex={-1}
      onKeyDown={event=>{if(event.key==="Escape") jump("point-"+item.start)}}
      className={(item.unclear?"":"green")+(active===item.start?" chosen":"")}>{item.quote}</mark></span>)}{text.slice(items.at(-1)?.end ?? 0)}</p>
    {active!==null && <button className="action return" onClick={()=>jump("point-"+active)}><ArrowUpLeft size={16}/> Return to point</button>}
    {original}
    <h2>Review</h2>
    <p>Choose a point to find its exact wording. Local rules can miss details.</p>
    {!items.length && <p className="notice">No explicit requirements matched. Review the missing decisions below.</p>}
    {items.map(item=><div className="point" key={item.start}>
      <button className="cite" id={"point-"+item.start} aria-controls={"quote-"+item.start}
        aria-pressed={active===item.start} onClick={()=>{select(item.start);jump("quote-"+item.start)}}>
        <span><strong className={item.unclear?"maybe":"yes"}>{item.status}</strong> · {item.category}</span>
        <Quote size={16} aria-hidden="true"/>
        <span className="citation">“{item.quote}”</span>
        {item.reason && <small className="reason">{item.reason}</small>}
      </button>
    </div>)}
    {children}
  </>;
}
