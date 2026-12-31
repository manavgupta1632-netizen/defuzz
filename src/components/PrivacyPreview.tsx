"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { labelPattern, mask, problem, type Span } from "@/lib/privacy/mask";
import {mixedSample} from "@/data/sample";

const subscribe = () => () => {};
const privateField = {
  autoComplete:"off", autoCorrect:"off", autoCapitalize:"none", spellCheck:false,
  "data-gramm":"false",
};

type Props = {
  sample:string;
  isSample:boolean;
  followUp?:boolean;
  reviewer:React.ComponentType<{text:string;back:()=>void;original:React.ReactNode}>;
};

export default function PrivacyPreview({sample,isSample,reviewer:Reviewer,followUp}:Props){
  const interactive = useSyncExternalStore(subscribe, () => true, () => false);
  const [original,setOriginal]=useState(isSample?sample:"");
  const [draft,setDraft]=useState<string|null>(null);
  const [approved,approve]=useState<string|null>(null);
  const [notice,notify]=useState("");
  const [reveal,toggle]=useState(false);
  const field=useRef<HTMLTextAreaElement>(null);
  const history=useRef<Span[]>([]);
  const current=draft ?? original;
  const warning=problem(current);
  useEffect(()=>{
    if(approved!==null)document.querySelector<HTMLElement>("[data-review-start]")?.focus();
  },[approved]);

  function focusField(){
    requestAnimationFrame(()=>field.current?.focus());
  }

  function preview(){
    if(warning) return;
    const result=mask(original);
    history.current=result.spans;
    setDraft(result.text);
    notify("");
    focusField();
  }

  function check(manual=false){
    if(draft===null || warning) return;
    let selected="";
    if(manual && field.current){
      const {selectionStart:start,selectionEnd:end}=field.current;
      selected=draft.slice(start,end).trim();
      if(!selected || [...draft.matchAll(labelPattern)].some(m=>m.index<end && m.index+m[0].length>start)){
        notify("Select text in the preview without including an existing label.");
        focusField();
        return;
      }
    }
    const result=mask(draft,history.current,selected);
    if(result.text!==draft){
      history.current.push(...result.spans);
      setDraft(result.text);
      notify("More details were masked. Check the updated preview before continuing.");
      focusField();
      return;
    }
    if(manual) return;
    // Only this exact string crosses into the reviewer. Never pass the mapping.
    toggle(false);
    approve(draft);
  }

  if(approved!==null) return <Reviewer text={approved} original={original!==approved && <>
    <button className="action" aria-expanded={reveal} onClick={()=>toggle(!reveal)}>{reveal?"Hide original":"Reveal original on this device"}</button>
    {reveal && <p className="raw sourceText">{original}</p>}
  </>} back={()=>{toggle(false);approve(null);focusField()}}/>;

  const count=(draft?.match(labelPattern) ?? []).length;
  const limit=<div className="limit">
    <span role="alert">{current.length>0 && warning}</span>
    <span>{current.length.toLocaleString("en-US")} / 8,000</span>
  </div>;

  if(draft===null) return <section className="desk">
    <p className="label">{followUp?"Scope comparison":original===mixedSample?"Offline sample · synthetic Hinglish request":original===sample?"Sample request":"New brief"}</p>
    <h1>What did your client say?</h1>
    <p>Paste a message. You’ll check a masked copy before the local review.</p>
    <textarea {...privateField} ref={field} disabled={!interactive} aria-label="Client request"
      placeholder="Paste a client email or chat message…" rows={7} value={original}
      onChange={e=>setOriginal(e.target.value)}/>
    {limit}
    <div className="row">
      <button className="button" disabled={!interactive || !!warning} onClick={preview}>
        <ShieldCheck size={18}/> Check privacy
      </button>
      {!original&&<button className="action" disabled={!interactive} onClick={()=>setOriginal(sample)}>Use sample</button>}
      {!original&&!followUp&&<button className="action" disabled={!interactive} onClick={()=>setOriginal(mixedSample)}>Try Hinglish sample</button>}
    </div>
    <small className="local"><LockKeyhole size={15}/> This tab only. Reloading clears your request and masks.</small>
  </section>;

  return <section className="desk privacy">
    <p className="label"><ShieldCheck size={18}/> Privacy preview</p>
    <h1>Check the masked copy</h1>
    <p>Automatic masking can miss details. Select a name, address or other private text below, then choose <strong>Mask selection</strong> to hide every exact match.</p>
    <div className="row tools">
      <button className="action" disabled={!!warning} onClick={()=>check(true)}><EyeOff size={17}/> Mask selection</button>
      <span>{count} {count===1?"label":"labels"} in preview</span>
    </div>
    <textarea {...privateField} ref={field} aria-label="Masked preview" rows={6} value={draft}
      onChange={e=>{setDraft(e.target.value);notify("")}}/>
    {limit}
    <div role="status" className="notice">{notice}</div>
    <button className="action" aria-expanded={reveal} onClick={()=>toggle(!reveal)}>{reveal?"Hide original":"Show original"}</button>
    {reveal&&<p className="raw">{original}</p>}
    <div className="row">
      <button className="button" disabled={!!warning} onClick={()=>check()}>Review request <ArrowRight size={17}/></button>
      <button className="action" onClick={()=>{
        if(draft!==mask(original).text && !window.confirm("Discard preview edits and manual masks? Your original request will be kept.")) return;
        setDraft(null);history.current=[];toggle(false);notify("");focusField();
      }}>Edit original</button>
    </div>
    <small className="local"><LockKeyhole size={15}/> Only this copy is reviewed locally. Reloading clears all text and masks.</small>
  </section>;
}
