import {summarize, type Gap, type Point} from "../review";
import {readiness,type Group} from "./readiness";
import {decisions,type Decision} from "./extract";

export type Correction={value:string;replyId?:string; status:"Confirmed"|"Unclear"|"Missing"};
export type Changes=Record<string,Correction>;
export type Field="brief"|"checklist"|"en"|"hi"|"enMore"|"hiMore";
export type Draft={changes:Changes; edits:Partial<Record<Field,{base:string;value:string}>>;excluded?:Group[]};
export const empty:Draft={changes:{},edits:{}};

function briefText(quote:string){
  if (/ nahi chahiye$/i.test(quote)) return "Exclude "+quote.replace(/ nahi chahiye$/i,"");
  return quote.replace(/\s+(?:bhi ho|chahiye)$/i,"");
}

export function generate(points:Point[],changes:Changes,excluded:Group[]=[]){
  // Only derived copies are edited. Input offsets and quotations stay immutable.
  const current=points.flatMap(point=>{
    const edit=changes[point.start];
    if(!edit) return [point];
    if(edit.status==="Missing") return [];
    return [{...point,quote:edit.value,unclear:edit.status==="Unclear",status:edit.status,reason:""}];
  });
  const added=Object.entries(changes).filter(([key,c])=>key.startsWith("gap:")&&c.status==="Confirmed"&&c.value.trim())
    .map(([key,edit])=>({category:key.slice(4) as Gap,value:edit.value}));
  const resolved=added.map(item=>item.category);
  // Include additions when deriving subquestions, without fabricating source offsets.
  const additions=added.flatMap(({category,value})=>decisions.includes(category as Decision)
    ?[{category:category as Decision,quote:value}]:[]);
  const en=summarize(current,"en",resolved,additions);
  const hi=summarize(current,"hi",resolved,additions);
  const report=readiness(en.pending,excluded);
  const keep=(gap:Gap)=>!report.skipped.includes(gap);
  for(const summary of [en,hi]){
    summary.questions=summary.questions.filter((_,i)=>keep(summary.pending[i]));
    summary.pending=summary.pending.filter(keep);
    summary.missing=summary.missing.filter(keep);
  }
  const facts:string[]=[],tasks:string[]=[];
  function include(category:Gap,value:string,label:string,task=value){
    facts.push(category+" — "+value+label);
    if(["Deliverable","Pages","Features"].includes(category)) tasks.push("[ ] "+task+label);
  }
  for(const point of current){
    if(point.unclear) continue;
    const edited=changes[point.start];
    include(point.category,edited?point.quote:briefText(point.quote),edited?.replyId?" (Client reply)":edited?" (Edited by you)":"",point.quote);
  }
  for(const item of added) include(item.category,item.value,changes["gap:"+item.category]?.replyId?" (Client reply)":" (Added by you)");
  const brief=[...new Set(facts),...en.pending.map(k=>k+" — To be confirmed")].join("\n");
  return {report,pending:en.pending,missing:en.missing,added,outputs:{
    brief:brief||"To be confirmed",
    checklist:[...new Set(tasks)].join("\n")||"To be confirmed",
    en:en.questions.slice(0,5).join("\n"),hi:hi.questions.slice(0,5).join("\n"),
    enMore:en.questions.slice(5).join("\n"),hiMore:hi.questions.slice(5).join("\n")
  }};
}

export function documentSections(draft:Draft,generated:ReturnType<typeof generate>["outputs"],language:"en"|"hi",expanded=false){
  const more=language==="en"?"enMore":"hiMore";
  return ([["Project brief","brief"],["Checklist","checklist"],["Questions",language]] as const).map(([name,key])=>{
    const first=draft.edits[key]?.value ?? generated[key];
    const second=key===language && expanded ? draft.edits[more]?.value ?? generated[more] : "";
    const value=[first,second].filter(Boolean).join("\n");
    return {name,edited:!!draft.edits[key] || (expanded && key===language && !!draft.edits[more]),text:value.trim()?value:key===language?"No open questions":"To be confirmed"};
  });
}

export type Sections=ReturnType<typeof documentSections>;
export function markdown(sections:Sections){
  // Indented code blocks keep user-supplied HTML and Markdown inert.
  return sections.map(({name,edited,text})=>"## "+name+(edited?" (Edited by you)":"")+
    "\n\n"+text.split("\n").map(line=>"    "+line).join("\n")).join("\n\n")+"\n";
}
