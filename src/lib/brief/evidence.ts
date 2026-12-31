// Map each normalized code unit back to the approved preview, including emoji.
function normalize(text:string,keepLines=false){
  const offsets:number[]=[];
  let value="";
  for(let i=0;i<text.length;i++){
    const char=text[i];
    if(keepLines && /[\r\n]/.test(char)){
      offsets.push(i);
      value+="\n";
      continue;
    }
    if(/\s/.test(char) && value.endsWith(" ")) continue;
    offsets.push(i);
    value+=/\s/.test(char)?" ":char.replace(/[‘’]/g,"'").replace(/[“”]/g,'"');
  }
  offsets.push(text.length);
  return {value,offsets};
}

export function evidenceIndex(source:string,keepLines=false){
  const {value,offsets}=normalize(source,keepLines);
  function span(start:number,length:number){
    const end=offsets[start+length];
    return {start:offsets[start],end,quote:source.slice(offsets[start],end)};
  }
  function resolve(candidate:string){
    const query=normalize(candidate.trim()).value;
    const start=value.indexOf(query);
    if(!query || start<0 || value.indexOf(query,start+1)>=0) return null;
    return span(start,query.length);
  }
  return {value,span,resolve};
}
