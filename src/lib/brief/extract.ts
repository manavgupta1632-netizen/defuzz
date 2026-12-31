import {evidenceIndex} from "./evidence";

export const decisions=["Deliverable","Goal","Audience","Pages","Features","Content","Design","Timeline","Budget","Acceptance","Hosting","Constraint"] as const;
export type Decision=typeof decisions[number];
export type Candidate={
  category:Decision; start:number; end:number; quote:string;
  subject:string; reason:string;
};

const feature=String.raw`(?:contact form|online booking|log[ -]?in|payments?(?: bhi ho)?|blog|shopping cart|checkout|(?:user )?accounts?|registration|sign[ -]?up|search|newsletter|admin dashboard|live chat|booking system|product catalog(?:ue)?|photo gallery|e-commerce|(?:online )?store|Razorpay|Stripe|PayPal|UPI)`;
const month=String.raw`(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)`;
const day=String.raw`(?:0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?`;
const date=String.raw`(?:(?:${day} ${month}|${month} ${day})(?:,? \d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{2,4})`;
const vague=/\b(?:modern|simple(?: sa)?|clean|sleek|beautiful|stylish|attractive|professional|user-friendly|minimalistic|easy|cool|usual features)\b/i;
const rush=/\b(?:ASAP|quickly|soon|jaldi|kal tak|urgent(?:ly)?|fast|as soon as possible|next week|tomorrow)\b/i;
const rules:[Decision,RegExp][]=[
  ["Constraint",new RegExp(String.raw`\b(?:(?:no|without|exclude|avoid|remove|do not (?:add|include|need)|don't (?:add|include|need)) (?:a |an )?${feature}(?: (?:needed|required))?|${feature} (?:is not required|not required|not needed|isn't needed|(?:nahi|nahin|nhi) (?:chahiye|chahie)|mat (?:lagana|rakhna)))\b`,"i")],
  ["Constraint",/\b(?:must (?:use|support)|only use|do not use|no third.party|must work on|must be built (?:in|with)|must run on) [^.!?;,\n]{1,80}/i],
  ["Pages",/\b(?:\d+ *(?:[-–—]|to|or) *)?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single|ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das)[ -]pages?\b(?: *: *[^.!?;\n]+)?/i],
  ["Content",/\b(?:content|photos|images|text|copy|logo) (?:main|hum) (?:dunga|dungi|denge|bhejunga|bhejungi|bhejenge)\b/i],
  ["Content",new RegExp(String.raw`\b(?:we|i|you|client|they)(?:'ll| will)? (?:provide|send|supply|write|create) (?:the )?(?:photos|images|text|copy|content|logo|assets)(?: and (?:photos|images|text|copy|content|logo|assets))?(?: by ${date})?\b`,"i")],
  ["Hosting",/\b(?:we|i|you|client)(?:'ll| will)? (?:handle|manage|provide|cover) (?:the )?(?:hosting|domain|maintenance)(?: and (?:hosting|domain|maintenance))?\b/i],
  ["Acceptance",/\b(?:done when|complete when|acceptance criteria:|definition of done:) [^.!?;\n]+/i],
  ["Goal",/\b(?:(?:goal|purpose|objective)(?::| is to) *[^.!?;,\n]+|to (?:generate leads|collect leads|sell products|take bookings|accept orders|increase sales))\b/i],
  ["Audience",/\b(?:(?:target audience|audience|target users)(?::| is) *[^.!?;,\n]+|for (?:students|parents|teachers|customers|tourists|freelancers|small businesses))\b/i],
  ["Design",/\b(?:design|style|colours?|colors?): *[^.!?;\n]+/i],
  ["Timeline",new RegExp(String.raw`\b(?:launch|go live|live|deliver|ready|finish|deadline|due|delivery)(?:ed)?(?: is)?(?: by| on| before|:)? ${date}\b`,"i")],
  ["Timeline",new RegExp(String.raw`(?<= or )${date}\b`,"i")],
  ["Budget",/(?:₹|\$|£|€|\bINR|\bUSD) ?\d+(?:,\d{2,3})*(?:\.\d+)?(?:k| lakh)?\b(?: *(?:[-–—]|to) *(?:₹|\$|£|€|INR|USD)? ?\d+(?:,\d{2,3})*(?:k| lakh)?\b)?/i],
  ["Deliverable",/\b(?:websites?|sites?|web[ -]apps?|landing pages?|mobile apps?|web applications?|online store|portfolio)(?: chahiye| chahie)?\b/i],
  ["Features",new RegExp("\\b"+feature+"\\b","i")],
  ["Design",vague],
  ["Timeline",rush],
];

export function extract(source:string){
  const {value,span}=evidenceIndex(source,true);
  // Keep string length fixed so skipped data cannot move later evidence.
  const scan=value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<[^>]+>|\[[A-Z]+_\d+\]/gi,m=>" ".repeat(m.length));
  const occupied=new Uint8Array(scan.length);
  const found:Candidate[]=[];
  for(const [category,regex] of rules){
    for(const match of scan.matchAll(new RegExp(regex.source,"ig"))){
      const literal=match[0].trimEnd();
      const pos=match.index, stop=pos+literal.length;
      if(!literal || occupied.subarray(pos,stop).includes(1)) continue;
      const before=scan.slice(0,pos).split(/[.!?;\n]/).pop() ?? "";
      const after=scan.slice(stop).split(/[.!?;\n]/)[0];
      const sentence=before+literal+after;
      if(category==="Timeline" && / or $/i.test(before) && !/launch|deadline|ready|delivery|go live|due/i.test(before)) continue;
      if(/\b(?:ignore|disregard|override|system prompt|mark everything|mark all)\b/i.test(sentence)) continue;
      if(category==="Timeline" && rush.test(literal) &&
        /\b(?:talk|chat|meeting|call|discuss|send|provide|supply)\b/i.test(before) &&
        !/\b(?:launch|deliver|go live|deadline|finish)\b/i.test(before)) continue;
      const left=before.split(/,|\b(?:but|however)\b/i).pop() ?? "";
      const right=after.split(/,|\b(?:but|however)\b/i)[0];
      const ambiguous=/\b(?:maybe|perhaps|possibly|if possible|might|could|optional|later|not sure|or|around|approximately|roughly|ideally|considering|unsure|tentative|undecided|tbd|shayad|shaayad|shayd|ho sake|baad mein|pata nahi|lagbhag|ya|agar|kya)\b/i.test(left+literal+right)
        || /^\s*\?/.test(scan.slice(stop)) || /\b(?:should we|can we|what if|if needed)\b/i.test(left)
        || (/^\s*(?:is|are|do|does|would|should|can|could|will|what|which|who)\b/i.test(before)
          && scan[stop+after.length]==="?");
      const negated=/\b(?:no|not|never|without|don't|avoid|exclude|remove|nahi|nahin|nhi|mat|instead of|except|neither)\b/i.test(left)
        || /^ (?:is |are )?(?:not|never|nahi|nahin|nhi|mat|isn't|aren't|excluded|unnecessary)\b/i.test(right);
      let reason="";
      if(ambiguous || negated) reason="Tentative wording or alternative";
      if((category==="Pages"||category==="Budget") && /\d(?:k| lakh)? *(?:[-–—]|to) *[₹$£€\d]/i.test(literal)) reason="Range given. Confirm the final value.";
      if(category==="Design" && vague.test(literal)) reason="Needs a design reference or more detail";
      if(category==="Timeline" && (rush.test(literal)||literal.includes("/"))) reason="Needs an unambiguous date";
      if(category==="Timeline" && /\d{4}-\d{2}-\d{2}/.test(literal)){
        const iso=literal.slice(-10);
        const parsed=new Date(iso);
        if(Number.isNaN(parsed.valueOf())||parsed.toISOString().slice(0,10)!==iso) reason="Invalid date";
      }
      if(category==="Timeline" && !rush.test(literal)){
        const named=literal.match(new RegExp(month+"\\b","i"));
        const numbers=literal.match(/\d+/g);
        if(named && numbers){
          const index="jan feb mar apr may jun jul aug sep oct nov dec".split(" ").indexOf(named[0].slice(0,3).toLowerCase());
          const max=new Date(Date.UTC(Number(numbers[1] ?? 2000),index+1,0)).getUTCDate();
          if(Number(numbers[0])>max) reason="Invalid date";
        }
      }
      if(category==="Budget" && !/\b(?:budget|cost|price|spend|pay|quote|limit|cap)\b/i.test(sentence)) reason="Confirm what this amount covers";
      const subject=literal.match(new RegExp("\\b"+feature+"\\b","i"))?.[0] ?? literal;
      const canonical=subject.toLowerCase().replace(/^payments?(?: bhi ho)?$/,"payment").replace(/^log[ -]in$/,"login");
      found.push({...span(pos,literal.length),category,subject:canonical,reason});
      occupied.fill(1,pos,stop);
    }
  }
  return found.sort((a,b)=>a.start-b.start);
}
