import {mask,problem} from "../privacy/mask";

export type Sheet={brief:string;checklist:string};
export const kinds=["Covered","Changed","Removed","Added","Unclear"] as const;
type Row={kind:typeof kinds[number];start:number;quote:string;old:string[];subject:string;value:string;reason:string};
const words="zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const count="(\\d{1,3}|"+words.join("|")+")";
const pages=new RegExp("\\b"+count+"[ -]+pages?\\b","i");
const instead=new RegExp("\\b"+count+"(?: pages?)? instead of "+count+"(?: pages?)?\\b","i");
const number=(s:string)=>/^\d+$/.test(s)?Number(s):words.indexOf(s.toLowerCase());
const patterns:Record<string,RegExp>={
  Pages:pages,Payments:/\b(?:(?:online|card) )?payments?(?: gateway)?\b/i,
  Booking:/\b(?:online )?(?:bookings?|reservations?|appointment scheduling)(?: system)?\b/i,
  Blog:/\bblogs?\b/i,Design:/\bdesign\b/i,Contact:/\bcontact form\b/i,
  Login:/\b(?:login|sign[ -]?in)\b/i,Cart:/\b(?:shopping )?cart\b/i
};
const fields=["brief","checklist"] as const;
export function lines(sheet:Sheet){
  return fields.flatMap(field=>sheet[field].split("\n").map((text,i)=>({id:field+":"+i,text})));
}
const tentative=/\?|\b(?:maybe|might|perhaps|possibly|could|or|unsure|if|not|never|don't|don’t|without|no|optional|around|about|roughly|consider|avoid|unless|skip|cancel|instead of adding)\b/i;
const removal=/\b(?:remove|drop|delete|exclude|cut)\b/i;
export function compare(sheet:Sheet,text:string):Row[]{
  if(problem(text)||mask(text).text!==text)throw new Error("Check privacy first.");
  const source=lines(sheet);
  const rows:Row[]=[];
  for(const match of text.matchAll(/[^,;.\n!?]+[!?]?/g)){
    const chunk=match[0].trim();
    if(!chunk)continue;
    const parts=chunk.split(/\s+(?:and|then|but)\s+/i);
    let offset=match.index;
    for(const quote of parts){
      const start=text.indexOf(quote,offset);
      offset=start+quote.length;
      const pair=quote.match(instead);
      const keys=Object.keys(patterns).filter(k=>patterns[k].test(quote)||(k==="Pages"&&pair));
      const subject=keys.length===1?keys[0]:"Other";
      const pattern=patterns[subject];
      const hits=pattern?source.filter(l=>pattern.test(l.text)&&!/to be confirmed/i.test(l.text)):[];
      const row:Row={kind:"Unclear",quote,start,subject,old:hits.map(h=>h.id),value:"",reason:"Clarify the wording or edit the masked copy to separate requests."};
      rows.push(row);
      if(!pattern||tentative.test(chunk)||hits.some(h=>tentative.test(h.text)||removal.test(h.text)))continue;
      const drop=removal.test(quote);
      if(parts.length>1&&removal.test(parts[0])&&!drop&&!/\badd\b/i.test(quote))continue;
      if(drop){
        if(quote.replace(pattern,"").replace(removal,"").replace(/\b(?:please|the|our|all)\b/gi,"").trim())continue;
        if(!hits.length||subject==="Pages"||hits.some(h=>h.text.replace(pattern,"").replace(/^(?:\[ \]|Features? —|Deliverable —)\s*/i,"").replace(/\b(?:include|add|support|with)\b/gi,"").match(/[\p{L}\d]/u)))continue;
        row.kind="Removed";row.reason="Explicit removal of an approved line.";continue;
      }
      if(subject==="Pages"){
        const n=number((pair??quote.match(pages))![1]);
        const prior=new Set(hits.map(h=>number(h.text.match(pages)![1])));
        if(n<1||prior.size>1||pair&&!prior.has(number(pair[2]))||
          hits.some(h=>pages.test(h.text.replace(pages,"")))||
          !pair&&(/\d\s*[-–]|\b(?:more|extra|additional|another|plus|add)\b/i.test(quote)||
            new RegExp("\\b"+count+"\\s+to\\b","i").test(quote)||pages.test(quote.replace(pages,""))))continue;
        row.value=n+" pages";
        row.kind=!hits.length?"Added":prior.has(n)?"Covered":"Changed";
        row.reason="Compared the stated page totals.";
      }else if(hits.length){
        const rest=quote.replace(pattern,"").replace(/\b(?:a|the|keep|include|add|please|with|same)\b/gi,"").trim();
        if(rest)continue;
        row.kind="Covered";row.reason="Already listed in the approved scope.";
      }else{
        if(/\b(?:change|replace|instead|keep|stop|disable)\b/i.test(quote))continue;
        row.kind="Added";row.value=quote.replace(/^(?:please )?(?:add|include)\s+/i,"");
        row.reason="No matching approved line found.";
      }
    }
  }
  for(const row of rows){
    if(rows.some(other=>other!==row&&other.subject===row.subject)){
      row.kind="Unclear";row.reason="Multiple mentions. Confirm a single instruction.";
    }
  }
  return rows;
}

export function revise(sheet:Sheet,text:string,rows:Row[],accepted:number[]){
  if(JSON.stringify(rows)!==JSON.stringify(compare(sheet,text)))throw new Error("Comparison changed.");
  if(!accepted.length)return null;
  const chosen=Array.from(new Set(accepted),i=>rows[i]);
  if(chosen.some(r=>!r||r.kind==="Covered"||r.kind==="Unclear"))throw new Error("Review decisions.");
  const result={...sheet};
  for(const field of fields){
    const output=sheet[field].split("\n").flatMap((line,i)=>{
      const changes=chosen.filter(r=>r.old.includes(field+":"+i));
      if(changes.some(r=>r.kind==="Removed"))return [];
      return [changes.reduce((s,r)=>s.replace(pages,r.value),line)];
    });
    for(const row of chosen)if(row.kind==="Added")output.push((field==="brief"?row.subject+" — ":"[ ] ")+row.value);
    result[field]=output.join("\n").trim()||"To be confirmed";
  }
  return result;
}
