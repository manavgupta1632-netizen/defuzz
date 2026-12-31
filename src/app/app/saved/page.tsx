"use client";

import {useEffect,useState} from "react";
import QuestionLinks from "@/components/QuestionLinks";
import {load,address,base} from "@/lib/db/projects";
import {Review} from "@/components/Editor";

type Data=Awaited<ReturnType<typeof load>>;
export default function Saved(){
  const [data,setData]=useState<Data>();
  const [revision,setRevision]=useState(0);
  const [failed,fail]=useState(false);
  useEffect(()=>{
    const query=new URLSearchParams(window.location.search);
    const id=query.get("id")??"";
    const kind=query.get("kind")==="cloud"?"cloud":"local";
    load({id,kind,revision:0}).then(record=>{
      setRevision(Number(query.get("revision")??record.revision));
      setData(record);
    }).catch(()=>fail(true));
  },[]);
  const selected=data?.versions.find(v=>v.revision===revision);
  if(failed || (data&&!selected)) return <section className="desk"><h1>Brief unavailable</h1>
    <p>Check the browser or account you used to save it. It may also have been deleted.</p>
    <a className="action" href={base+"/app/"}>Back to My briefs</a></section>;
  if(!data || !selected) return <p role="status">Opening your brief…</p>;
  const historical=data.revision!==revision || selected.state==="approved";
  return <div className="savedPage">
    <details className="versions">
      <summary>{selected.snapshot.title} · Version {revision} · Version history</summary>
      {data.versions.map(v=><a className="action" key={v.revision} href={address(data,v.revision)}>
        Version {v.revision} · {v.state} · {new Date(v.created).toLocaleString()}
      </a>)}
    </details>
    {historical && <p>Viewing a snapshot. Saving your edits creates a separate brief.</p>}
    {!historical && data.kind==="cloud" && <QuestionLinks snapshot={selected.snapshot} project={data} title={data.title}/>}
    <Review text={selected.snapshot.text} original={null} initial={{project:data,snapshot:selected.snapshot,historical}}/>
  </div>;
}
