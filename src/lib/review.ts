import {englishPhrase} from "./brief/hinglish";
import {extract, type Candidate, type Decision} from "./brief/extract";

export type Gap=Decision|"Payment method"|"Page names"|"Copy owner"|"Complexity";
export type Language="en"|"hi";
// Order is the tie breaker for equal weights. Ask about scope before styling.
const prompts:Record<Gap,[number,string,string]>={
  Deliverable:[15,"What should we deliver?","Kya banana hai?"],
  Pages:[15,"How many pages do you need?","Kitne pages chahiye?"],
  "Page names":[15,"Which pages should we include?","Kaun se pages chahiye?"],
  Features:[15,"Which features should be included?","Kaun se features chahiye?"],
  "Payment method":[15,"Which payment method should the site support?","Kaunsa payment method chahiye?"],
  Complexity:[15,"What should stay simple with payments and accounts in scope?","Payments aur accounts ke saath kya simple rakhna hai?"],
  Constraint:[15,"Which restrictions or exclusions should we follow?","Kaun si pabandiyan ya exclusions hain?"],
  Timeline:[10,"What is the final launch date?","Final launch date kya hai?"],
  Acceptance:[10,"What will count as finished?","Kaam kab complete maana jayega?"],
  Content:[10,"Who will provide the content?","Content kaun dega?"],
  "Copy owner":[10,"Who will write the website copy?","Website ka text kaun likhega?"],
  Goal:[10,"What should this project achieve?","Project ka main goal kya hai?"],
  Design:[10,"Can you share a design reference?","Koi design reference share kar sakte hain?"],
  Budget:[10,"What budget should we work within?","Budget kitna hai?"],
  Audience:[5,"Who is this for?","Yeh kiske liye hai?"],
  Hosting:[5,"Who will manage hosting and upkeep?","Hosting aur maintenance kaun sambhalega?"],
};
const priority=(Object.keys(prompts) as Gap[]).sort((a,b)=>prompts[b][0]-prompts[a][0]);
const core:Decision[]=["Deliverable","Goal","Audience","Pages","Features","Content","Design","Timeline","Budget","Acceptance","Hosting"];

function key(item:Candidate){
  const quote=item.quote.toLowerCase().replace(/\s+/g," ");
  if(item.category==="Pages"){
    const number=englishPhrase(quote).split(/[ -]/)[0];
    const word=["zero","one","two","three","four","five","six","seven","eight","nine","ten"].indexOf(number);
    return number==="single"?"1":word>=0?String(word):number;
  }
  if(item.category==="Timeline") return quote.replace(/^(launch|deliver|deadline|go live|due|ready|live|finish|delivery)( is)?( by| on|:)? /,"");
  return quote;
}

function classify(found:Candidate[]){
  for(const category of ["Pages","Timeline","Budget"]){
    const candidates=found.filter(i=>i.category===category);
    if(new Set(candidates.map(key)).size>1){
      for(const item of candidates) item.reason="Conflicting values. Confirm which one applies.";
    }
  }
  for(const asset of ["photos","images","text","copy","content","logo","assets","hosting","domain","maintenance"]){
    const claims=found.filter(i=>(i.category==="Content" || i.category==="Hosting") && i.quote.toLowerCase().includes(asset));
    const owners=new Set(claims.map(i=>englishPhrase(i.quote).toLowerCase().match(/^\w+/)?.[0]));
    if(owners.size>1) for(const item of claims) item.reason="Conflicting owners. Confirm who is responsible.";
  }
  const excluded=new Set(found.filter(i=>i.category==="Constraint").map(i=>i.subject));
  const conflicts=new Set(found.filter(i=>i.category==="Features" && excluded.has(i.subject)).map(i=>i.subject));
  return found.map(item=>{
    const reason=conflicts.has(item.subject)?"Requested and excluded. Confirm the intended scope.":item.reason;
    return {...item,reason,unclear:!!reason,status:reason?"Unclear" as const:"Confirmed" as const};
  });
}

export function review(input:string,language:Language="en"){
  return summarize(classify(extract(input)), language);
}

export type Point=ReturnType<typeof classify>[number];

export function summarize(items:Point[],language:Language="en",resolved:Gap[]=[],additions:Pick<Point,"category"|"quote">[]=[]){
  const gaps=new Set<Gap>(core.filter(category=>!items.some(i=>i.category===category)));
  const open=new Set<Gap>(items.filter(i=>i.unclear).map(i=>i.category));
  const confirmed=items.filter(i=>!i.unclear);
  const has=(category:Decision,re:RegExp)=>[...confirmed,...additions].some(i=>i.category===category && re.test(i.quote));

  if(has("Pages",/./) && !has("Pages",/:/)) gaps.add("Page names");
  if(has("Content",/photos|images|logo|assets/i) && !has("Content",/text|content|copy/i)) gaps.add("Copy owner");
  if(has("Features",/payment/i)){
    if(!has("Features",/razorpay|stripe|paypal|upi/i)) gaps.add("Payment method");
    if(has("Features",/accounts/i) && items.some(i=>i.category==="Design" && /simple/i.test(i.quote))) open.add("Complexity");
  }
  for(const decision of resolved) gaps.delete(decision);
  const pending=priority.filter(k=>open.has(k)||gaps.has(k));
  const questions=pending.map(k=>{
    if(k==="Features" && open.has(k)){
      const quotes=[...new Set(items.filter(i=>i.unclear && i.category===k).map(i=>i.quote))];
      return language==="en"?"Should we include "+quotes.join(", ")+"?":quotes.join(", ")+" include karna hai?";
    }
    return prompts[k][language==="en"?1:2];
  });
  const checklist=[...new Set(confirmed.filter(i=>["Deliverable","Features","Pages"].includes(i.category)).map(i=>i.quote))];
  return {items,questions,pending,missing:[...gaps],checklist};
}
