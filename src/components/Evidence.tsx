import {useState, type ReactNode} from "react";
import {ArrowUpLeft, Quote} from "lucide-react";
import type {Changes,Correction} from "@/lib/brief/workspace";
import type {review} from "@/lib/review";

type Items=ReturnType<typeof review>["items"];

function jump(id:string){
  const node=document.getElementById(id);
  node?.focus({preventScroll:true});
  node?.scrollIntoView({block:"center"});
}

export default function Evidence({text,items,original,children,changes,change}:{
  text:string;items:Items;original:ReactNode;children?:ReactNode;
  changes:Changes;change:(key:string,value:Correction)=>void;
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
    {items.map(item=>{
      const edit=changes[item.start];
      return <div className="point" key={item.start}>
      <button className="cite" id={"point-"+item.start} aria-controls={"quote-"+item.start}
        aria-pressed={active===item.start} onClick={()=>{select(item.start);jump("quote-"+item.start)}}>
        <span><strong className={edit?"owner":item.unclear?"maybe":"yes"}>{edit?(edit.replyId?"Client reply · ":"Edited by you · ")+edit.status:item.status}</strong> · {item.category}</span>
        <Quote size={16} aria-hidden="true"/>
        {edit && <span className="revision">{edit.status==="Missing"?"To be confirmed":edit.value}</span>}
        <span className="citation">{edit?"Original wording · ":""}“{item.quote}”</span>
        {!edit && item.reason && <small className="reason">{item.reason}</small>}
      </button>
      <PointEditor name={item.category} current={edit??{value:item.quote,status:item.status}} save={value=>change(String(item.start),value)}/>
    </div>})}
    {children}
  </>;
}

export function PointEditor({name,current,initial,save}:{name:string;initial?:string;current?:Correction;save:(edit:Correction)=>void}){
  const [open,setOpen]=useState(false);
  const label=(current||initial?"Edit ":"Add ")+name;
  if(!open) return <button className="action adjust" onClick={()=>setOpen(true)}>{label}</button>;
  return <form className="correction" onSubmit={event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const value=String(data.get("value")).trim();
    const status=(data.get("status")??"Confirmed") as Correction["status"];
    if(!value && status!=="Missing") return;
    save({value,status});
    setOpen(false);
  }}>
    <label>{name} wording<input name="value" defaultValue={current?.value??initial} required pattern=".*\S.*" autoComplete="off"/></label>
    {current && <label>Status<select name="status" defaultValue={current.status}>
      <option>Confirmed</option><option>Unclear</option><option>Missing</option>
    </select></label>}
    <div className="row"><button type="submit" className="button">Apply change</button>
    <button type="button" className="action" onClick={()=>setOpen(false)}>Cancel</button></div>
  </form>;
}
