import {useEffect,useState} from "react";
import {connection,projected} from "@/lib/db/cloud";
import {address,validated,type Project,type Snapshot} from "@/lib/db/projects";
import {generate} from "@/lib/brief/workspace";
import {mask} from "@/lib/privacy/mask";
import type {Question} from "@/lib/db/links";

type Reply={link_id:string;question_id:string;not_sure:boolean;messages:{masked_text:string}|null};
type Props={project:Project;snapshot:Snapshot;list:Question[];again:(ids:string[])=>void};
export default function ReviewReplies({project:p,snapshot:s,list,again}:Props){
  const [rows,setRows]=useState<Reply[]>([]);
  const [choices,choose]=useState<Record<string,string>>({});
  const [notice,say]=useState("");
  const [offline,warn]=useState(false);
  const [busy,wait]=useState(false);
  const [done,finish]=useState(false);
  useEffect(()=>{
    let live=true,running=false;
    async function poll(){
      if(document.hidden||running||done)return;
      running=true;
      const {data,error}=await connection().from("client_answers")
        .select("link_id,question_id,not_sure,messages(masked_text)").eq("project_id",p.id)
        .eq("revision",p.revision).eq("review_state","pending");
      running=false;
      if(!live)return;
      warn(!!error);
      if(!error)setRows(data as unknown as Reply[]);
    }
    void poll();
    const timer=setInterval(poll,10000);
    document.addEventListener("visibilitychange",poll);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",poll)};
  },[p,done]);
  const entries=rows.flatMap(r=>{
    const q=list.find(q=>q.id===r.question_id);
    if(!q)return [];
    const answer=r.messages?.masked_text??"";
    const vague=r.not_sure||!answer.trim()||/^(soon|maybe|not sure|asap|tbd|unsure|later|idk|pata nahi|jaldi|shayad|shaayad|shayd|kal tak|baad mein)\b/i.test(answer.trim())||mask(answer).text!==answer;
    const matches=s.items.filter(i=>i.category===q.decision);
    const key=matches.length===1?String(matches[0].start):"gap:"+q.decision;
    const old=s.draft.changes[key]?.value||matches.map(i=>s.draft.changes[i.start]?.value||i.quote).join(" · ")||"Unresolved";
    return [{...q,answer,vague,key,old,manual:q.decision==="manual"||matches.length>1}];
  });
  async function apply(){
    if(busy||!rows.length)return;
    wait(true);
    try{
      const changes={...s.draft.changes},responses=[...s.responses??[]];
      for(const e of entries.filter(e=>choices[e.id]==="accept")){
        if(e.vague)throw new Error();
        responses.push({id:e.id,question:e.body,answer:e.answer});
        if(!e.manual)changes[e.key]={replyId:e.id,value:e.answer,status:"Confirmed"};
      }
      const draft={...s.draft,changes};
      const {outputs,pending}=generate(s.items,changes,s.draft.excluded);
      const snapshot=validated({...s,draft,outputs,pending,responses});
      const {data,error}=await connection().rpc("review_answers",{
        p_id:p.id,p_rev:p.revision,p_link:rows[0].link_id,p_choices:choices,p_snapshot:projected(snapshot)
      });
      if(error)throw new Error();
      setRows([]);choose({});
      if(data!==p.revision){
        const follow=entries.filter(e=>choices[e.id]==="ask");
        if(follow.length)say("Select these questions again in the new version: "+follow.map(e=>e.body).join(" · "));
        finish(true);return;
      }
      const ids=entries.filter(e=>choices[e.id]==="ask").map(e=>e.id);
      again(ids);
      say(ids.length?"Selected for a new link. Open Send questions to create it.":"Replies declined. Your brief is unchanged.");
    }catch{say("Could not apply this review. Check the latest version before trying again.")}
    finally{wait(false)}
  }
  if(done)return <p className="mail">Review saved. <a href={address(p)}>Open the new version</a>. Keep a separate copy of unsaved edits before leaving. {notice}</p>;
  if(!entries.length)return offline||notice?<p className="mail">{offline?"Checking for replies failed. Retrying…":notice}</p>:null;
  return <section className="mail">
    <h2>Review client replies</h2>
    <p>Compare against saved v{p.revision}. Approving creates a version from that saved copy. Manual output edits stay in place. Save unsaved edits separately before leaving.</p>
    {entries.map(e=><div className="reply" key={e.id}>
      <strong>{e.body}</strong><p>Saved · {e.old}</p><p>Client · {e.answer||"Not sure"}</p>
      {e.vague && <p>Keep this open. The reply is uncertain or contains private details.</p>}
      <label>Decision <select value={choices[e.id]??""} onChange={event=>choose({...choices,[e.id]:event.target.value})}>
        <option value="">Choose…</option>
        {!e.vague && <option value="accept">{e.manual?"Keep as evidence only":"Approve and update "+e.decision}</option>}
        <option value="reject">Reject</option><option value="ask">Ask again</option>
      </select></label>
    </div>)}
    <button className="button" disabled={busy||entries.length!==rows.length||entries.some(e=>!choices[e.id])} onClick={apply}>Apply review</button>
    <p role="status">{notice}</p>
  </section>;
}
