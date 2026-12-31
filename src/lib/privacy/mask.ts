const patterns = [
  ["URL", /\b(?:https?:\/\/|www\.)[^\s<>"“”]+(?<![.,;:!?)])/gi],
  ["URL", /\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|co|in|dev|app|ai|edu|gov|test|invalid)\b(?:\/[^\s<>"“”]*)?(?<![.,;:!?)])/gi],
  ["EMAIL", /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu],
  ["UPI", /[\w.+-]+@[a-z][\w-]*/gi],
  ["PAN", /\b[A-Z]{5}\d{4}[A-Z]\b/gi],
  ["PHONE", /(?<!\d)(?:\+?\d{1,3}[ .-]?)?\(\d{2,4}\)[ .-]?\d{3,5}[ .-]?\d{4}(?!\d)/g],
  ["NUMBER", /(?<!\d)\+?\d(?:[ \u00a0.-]?\d){8,}(?!\d)/g],
] as const;

export const labelPattern = /\[(?:PRIVATE|EMAIL|PHONE|ACCOUNT|UPI|AADHAAR|PAN|URL)_\d+\]/g;
type Hit = {start:number; end:number; kind:string};
export type Span = Hit & {
  value:string; token:string; maskedStart:number; maskedEnd:number;
};

export function problem(text:string){
  if(text.length>8000) return "Please shorten this to 8,000 characters or fewer.";
  return text.trim() ? "" : "Enter a request before continuing.";
}

function numberKind(value:string){
  const digits=value.replace(/\D/g,"");
  if(value.startsWith("+") || digits.length===10 || digits.length===11 ||
    (digits.length===12 && /^91[ -]?\d{5}[ -]?\d{5}$/.test(value))) return "PHONE";
  return digits.length===12 ? "AADHAAR" : "ACCOUNT";
}

// All offsets refer to JS string indices, also used by textarea.selectionStart.
// Each invocation maps its input to its output. Never infer raw offsets after edits.
export function mask(input:string, known:Span[]=[], selection=""){
  const hits:Hit[]=[];
  const reserved=new Set(input.match(labelPattern) ?? []);
  const tokens=new Map<string,string>();
  const counters=new Map<string,number>();
  const manual=new Set<string>();
  if(selection.trim()) manual.add(selection.trim());
  for(const entry of known){
    reserved.add(entry.token);
    const n=Number(entry.token.slice(entry.token.lastIndexOf("_")+1,-1));
    counters.set(entry.kind,Math.max(counters.get(entry.kind) ?? 0,n));
    tokens.set(entry.kind+":"+entry.value,entry.token);
    if(entry.kind==="PRIVATE") manual.add(entry.value);
  }
  for(const [kind,re] of patterns){
    for(const m of input.matchAll(re)){
      hits.push({start:m.index,end:m.index+m[0].length,kind:kind==="NUMBER"?numberKind(m[0]):kind});
    }
  }
  // Skip existing labels, including when the user masks a single letter.
  const labels=[...input.matchAll(labelPattern)];
  for(const value of manual){
    let from=0;
    for(const label of [...labels,undefined]){
      const until=label?.index ?? input.length;
      const chunk=input.slice(from,until);
      for(let i=chunk.indexOf(value);i!==-1;i=chunk.indexOf(value,i+value.length)){
        hits.push({kind:"PRIVATE",start:from+i,end:from+i+value.length});
      }
      if(label) from=label.index+label[0].length;
    }
  }
  hits.sort((a,b)=>a.start-b.start || b.end-a.end);
  const merged:Hit[]=[];
  for(const hit of hits){
    const last=merged.at(-1);
    if(last && hit.start<last.end){
      // A URL can contain an email. Never leave a partially overlapping suffix.
      if(hit.end>last.end){ last.end=hit.end; last.kind="PRIVATE"; }
    }else merged.push(hit);
  }
  const spans:Span[]=[];
  let text="",cursor=0;
  for(const hit of merged){
    const {start,end,kind}=hit;
    const value=input.slice(start,end);
    const key=kind+":"+value;
    let token=tokens.get(key);
    if(!token){
      let n=counters.get(kind) ?? 0;
      do { token="["+kind+"_"+(++n)+"]"; } while(reserved.has(token));
      counters.set(kind,n);
      tokens.set(key,token);
      reserved.add(token);
    }
    text+=input.slice(cursor,start);
    const maskedStart=text.length;
    text+=token;
    spans.push({...hit,value,token,maskedStart,maskedEnd:text.length});
    cursor=end;
  }
  return {text:text+input.slice(cursor),spans};
}
