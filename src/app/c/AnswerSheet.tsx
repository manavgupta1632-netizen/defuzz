"use client";

import {useEffect,useRef,useState} from "react";
import {createClient} from "@supabase/supabase-js";
import type {Sheet} from "@/lib/db/links";
import {mask} from "@/lib/privacy/mask";

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const api=url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store",referrerPolicy:"no-referrer"})}}):null;

export default function AnswerSheet(){
  const token=useRef("");
  const [sheet,show]=useState<Sheet>();
  const [answers,setAnswers]=useState<Record<string,string|null>>({});
  const [preview,review]=useState(false);
  const [status,setStatus]=useState("loading");
  const [notice,say]=useState("");
  useEffect(()=>{
    token.current ||= location.hash.slice(1);
    history.replaceState(history.state,"",location.pathname);
    if(!api || !/^[a-f0-9]{64}$/.test(token.current)){setStatus("closed");return}
    let live=true;
    async function open(){
      const result=await api?.rpc("read_questions",{p_token:token.current});
      if(!live)return;
      if(!result?.data){setStatus("closed");return}
      show(result.data);setStatus("ready");
    }
    void open();
    function changed(){if(location.hash)location.reload()}
    window.addEventListener("hashchange",changed);
    return ()=>{live=false;window.removeEventListener("hashchange",changed)};
  },[]);
  if(status==="sent")return <section className="desk"><h1>Replies delivered</h1><p>The project owner will review your answers. This link is now closed.</p></section>;
  if(status==="closed")return <section className="desk"><h1>Link unavailable</h1><p>Ask the project owner for a new question link.</p></section>;
  if(!sheet)return <p role="status">Opening questions…</p>;
  const complete=sheet.questions.every(q=>answers[q.id]===null || !!answers[q.id]?.trim());
  async function submit(){
    if(!complete||!api||status!=="ready")return;
    const clean=Object.fromEntries(Object.entries(answers).map(([id,v])=>[id,v===null?null:mask(v.trim()).text]));
    if(!preview || JSON.stringify(clean)!==JSON.stringify(answers)){
      setAnswers(clean);review(true);say("Check each answer and remove private details. The owner will receive only this copy.");return;
    }
    setStatus("sending");
    const {data,error}=await api.rpc("submit_answers",{p_token:token.current,p_answers:clean});
    if(error && error.message!=="Unavailable"){
      setStatus("ready");say("Delivery could not be confirmed. Check your connection and try again.");return;
    }
    setStatus(data?"sent":"closed");
  }
  return <section className="desk replies">
    <p className="label">Client correspondence · {sheet.questions.length} questions</p>
    <h1>{sheet.title}</h1>
    <p>Anyone with this link can reply once. No account needed. The owner will keep your answers with this project until deletion.</p>
    <fieldset disabled={status==="sending"}>
      <legend>{preview?"Review your copy":"Your answers"}</legend>
      {sheet.questions.map(({id,body},i)=><div className="reply" key={id}>
        <label htmlFor={id}>{i+1}. {body}</label>
        <textarea id={id} maxLength={1000} disabled={answers[id]===null} value={answers[id]??""}
          onChange={e=>setAnswers({...answers,[id]:e.target.value})}/>
        <label><input type="checkbox" checked={answers[id]===null}
          onChange={e=>setAnswers({...answers,[id]:e.target.checked?null:""})}/> Not sure</label>
      </div>)}
      <p role="status">{notice}</p>
      <button className="button" disabled={!complete} onClick={submit}>{status==="sending"?"Sending…":preview?"Send answers once":"Preview masked answers"}</button>
    </fieldset>
  </section>;
}
