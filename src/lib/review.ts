type Rule = [string,RegExp,string];
const rules: Rule[] = [
 ["Deliverable",/\b(?:websites?|sites?|web apps?|landing pages?)\b/i,"What should we deliver?"],
 ["Pages",/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]pages?\b/i,"How many pages do you need?"],
 ["Features",/\b(?:contact form|online booking|login|payments?|blog|shopping cart|checkout)\b/i,"Which features should be included?"],
 ["Timeline",/\b(?:launch|deliver|ready|finish)(?:ed)? (?:by|on) \d{1,2} (?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?: \d{4})?\b/i,"When should the project go live?"],
 ["Content",/\b(?:we|i|you|client)(?:['’]ll| will)? (?:provide|send|supply|write) (?:the )?(?:photos|text|copy|content)\b/i,"Who will provide the content?"],
 ["Acceptance",/\bdone when [^.!?\n]+/i,"What will count as finished?"],
 ["Design",/\b(?:modern|simple|clean|sleek)\b/i,"Can you share a design reference?"],
 ["Budget",/(?:₹|\$|£)\s?\d[\d,]*/,"What budget should we work within?"]
];
export function review(input:string){
 const items:{quote:string;start:number;category:string;unclear:boolean}[]=[];
 const questions:string[]=[];
 const missing:string[]=[];
 for (const [category,pattern,question] of rules){
   const matches = [...input.matchAll(new RegExp(category==="Timeline" ? pattern.source+"|\\b(?:ASAP|quickly|soon|jaldi)\\b":pattern.source,"gi"))];
   let open=!matches.length;
   if(!matches.length) missing.push(category);
   for (const m of matches) {
     const before=input.slice(0,m.index).split(/[.!?\n]/).pop() || "";
     const after=input.slice(m.index+m[0].length).split(/[.!?\n]/)[0];
     const uncertain=/\b(maybe|perhaps|if possible|no|not|without|don['’]t|avoid|exclude|might|could|or|ignore|instead of)\b/i.test(before)
       || /\b(not needed|isn't needed|optional|if possible|maybe|later|not required)\b/i.test(after)
       || /^(ASAP|quickly|soon|jaldi)$/i.test(m[0]) || category==="Design"
       || (matches.length>1 && ["Pages","Timeline","Budget"].includes(category));
     items.push({quote:m[0],start:m.index,category,unclear:uncertain});
     open ||= uncertain;
   }
   if(open) questions.push(question);
   if(category==="Content" && matches.some(m=>/photos/i.test(m[0])) && !matches.some(m=>/text|copy|content/i.test(m[0]))){
     missing.push("Copy owner");
     questions.push("Who will write the website copy?");
   }
 }
 return {items:items.sort((a,b)=>a.start-b.start), questions, missing};
}
