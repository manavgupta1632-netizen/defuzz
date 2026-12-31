"use client";

import {useEffect,useRef,useState} from "react";
import {Stamp} from "lucide-react";
import SignoffSheet,{type Scope} from "@/components/SignoffSheet";
import {mask} from "@/lib/privacy/mask";
import {publicClient} from "@/lib/db/publicClient";

export default function Decision(){
  const token=useRef("");
  const [scope,show]=useState<Scope>();
  const [status,setStatus]=useState("loading");
  const [attempt,retry]=useState(0);
  const [choice,choose]=useState<"approved"|"changes">();
  const [value,edit]=useState("");
  const [preview,check]=useState(false);
  const [notice,say]=useState("");
  const [consent,agree]=useState(false);
  const sending=useRef(false);
  useEffect(()=>{
    token.current ||= location.hash.slice(1);
    history.replaceState(history.state,"",location.pathname);
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    let active=true;
    async function load(){
      if(!publicClient||!/^[a-f0-9]{64}$/.test(token.current)){setStatus("closed");return}
      const {data,error}=await publicClient.rpc("read_signoff",{p_token:token.current}).abortSignal(controller.signal);
      if(!active)return;
      clearTimeout(timer);
      if(error){setStatus("offline");return}
      if(!data){setStatus("closed");return}
      show(data);setStatus("ready");
    }
    function change(){if(location.hash)location.reload()}
    window.addEventListener("hashchange",change);
    void load();
    return ()=>{active=false;controller.abort();clearTimeout(timer);window.removeEventListener("hashchange",change)};
  },[attempt]);
  const approving=choice==="approved";
  const text=value.trim();
  async function submit(){
    if(!choice||!scope||!publicClient||!text||sending.current||!consent)return;
    if(!approving && (!preview||mask(text).text!==text)){
      edit(mask(text).text);check(true);agree(false);return;
    }
    sending.current=true;
    setStatus("sending");say("");
    const {data,error}=await publicClient.rpc("decide_signoff",{
      p_token:token.current,p_outcome:choice,p_value:text
    }).abortSignal(AbortSignal.timeout(20000));
    sending.current=false;
    if(error?.message==="Unavailable"){setStatus("closed");return}
    if(error||!data){setStatus("ready");say("Decision unconfirmed. Check your connection or ask the owner before retrying.");return}
    setStatus("sent");
  }
  if(status==="offline")return <section className="desk"><h1>Couldn’t load the brief</h1><button className="button" onClick={()=>{retry(n=>n+1);setStatus("loading")}}>Try again</button></section>;
  if(status==="closed")return <section className="desk"><h1>Link unavailable</h1><p>Ask the owner to check the decision or share a fresh link.</p></section>;
  if(!scope)return <p role="status">Opening the saved version…</p>;
  if(status==="sent")return <section className="desk"><Stamp size={40}/><h1>{approving?"Version "+scope.revision+" approved":"Changes requested"}</h1>
    <p>{approving?"The approved wording is locked. Open decisions stay open.":"The owner can review your note and revise the brief."} This link is now closed.</p></section>;
  return <section className="desk signoff">
    <SignoffSheet scope={scope}/>
    <fieldset disabled={status==="sending"}>
      <legend>Your decision</legend>
      <p>Anyone with this link can respond once. Defuzz does not verify identity. This records project feedback, not a verified signature.</p>
      {(["approved","changes"] as const).map(option=><label key={option}>
        <input type="radio" name="decision" checked={choice===option} onChange={()=>{choose(option);edit("");check(false);agree(false);say("")}}/>
        {option==="approved"?"Approve version "+scope.revision:"Request changes"}
      </label>)}
      {choice && <>
        {approving?<label>Type your name<input type="text" maxLength={80} autoComplete="off" value={value} onChange={e=>{edit(e.target.value);agree(false)}}/></label>:
          <label>{preview?"Review masked note":"What should change?"}<textarea maxLength={1000} value={value} onChange={e=>{edit(e.target.value);check(false);agree(false)}}/></label>}
        {!approving&&text.length>1000&&<p role="alert">Shorten the masked note to 1,000 characters.</p>}
        {!approving&&!preview?<button className="button" disabled={!text} onClick={()=>{edit(mask(text).text);check(true)}}>Preview masked note</button>:<>
          <label><input type="checkbox" checked={consent} onChange={e=>agree(e.target.checked)}/>
            {approving?"I approve this exact version and agree to store my name as typed":"I checked the note for private details and agree to share it"} with the owner until project deletion.
          </label>
          <button className="button" disabled={!text||!consent||text.length>(approving?80:1000)} onClick={submit}>
            {status==="sending"?"Recording…":approving?"Confirm approval":"Send change request"}
          </button>
        </>}
      </>}
      {notice&&<p role="alert">{notice}</p>}
    </fieldset>
  </section>;
}
