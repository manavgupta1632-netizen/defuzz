import {readFileSync,readdirSync} from "node:fs";
import {join} from "node:path";

// Report counts only. Never echo a matched value, source line or URL.
const markers=[
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:sk-[A-Za-z0-9_-]{30,}|sb_secret_[A-Za-z0-9_-]{20,})/,
  /\b(?:SUPABASE_SERVICE_ROLE_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY)\b/,
  /(?:private|studio)@example\.invalid|juniper824/i,
  /\/[cs]\/#[a-f0-9]{64}/i
];
let checked=0,flagged=0;
for(const file of readdirSync("out",{recursive:true})){
  if(!/\.(?:html|txt|js|json|map|css|svg)$/i.test(file))continue;
  const text=readFileSync(join("out",file),"utf8");
  checked++;
  const privileged=[...text.matchAll(/\beyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)]
    .some(m=>/"role"\s*:\s*"service_role"/.test(Buffer.from(m[1],"base64url").toString()));
  if(privileged||markers.some(re=>re.test(text)))flagged++;
}
console.log("Public export checked",checked,"files. Flagged",flagged);
if(!checked||flagged)process.exitCode=1;
