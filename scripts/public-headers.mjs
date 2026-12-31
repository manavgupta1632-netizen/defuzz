import {writeFileSync} from "node:fs";
// Vercel deploys out/ as the project root.
writeFileSync("out/vercel.json",JSON.stringify({
  headers:[{source:"/c/:path*",headers:[
    {key:"Cache-Control",value:"private, no-store"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"X-Robots-Tag",value:"noindex, nofollow"}
  ]}]
}));
