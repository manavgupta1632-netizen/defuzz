const counts:Record<string,string>={ek:"1",do:"2",teen:"3",chaar:"4",char:"4",paanch:"5",panch:"5",chhe:"6",saat:"7",aath:"8",nau:"9",das:"10"};
export function englishPhrase(quote:string){
  const clean=quote.trim().replace(/\s+/g," ");
  const owned=clean.match(/^(content|photos|images|text|copy|logo) (main|hum) (?:dunga|dungi|denge|bhejunga|bhejungi|bhejenge)$/i);
  if(owned)return (owned[2].toLowerCase()==="main"?"I":"We")+" will provide "+owned[1];
  if(/ (?:nahi|nahin|nhi) (?:chahiye|chahie)| mat (?:lagana|rakhna)$/i.test(clean)){
    return "Exclude "+clean.replace(/ (?:(?:nahi|nahin|nhi) (?:chahiye|chahie)|mat (?:lagana|rakhna))$/i,"");
  }
  return clean.replace(/ (?:bhi ho|chahiye|chahie)$/i,"")
    .replace(/^[a-z]+(?=[ -]pages?\b)/i,w=>counts[w.toLowerCase()]??w);
}
