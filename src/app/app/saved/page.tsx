"use client";

import {useEffect,useState} from "react";
import {load,base} from "@/lib/db/projects";
import {Review} from "@/components/Editor";
import ScopeReview from "@/components/ScopeReview";

type Data=Awaited<ReturnType<typeof load>>;
export default function Saved(){
  const [data,setData]=useState<Data>();
  const [revision,setRevision]=useState(0);
  const [changes,setChanges]=useState(false);
  const [failed,fail]=useState(false);
  useEffect(()=>{
    const query=new URLSearchParams(window.location.search);
    const id=query.get("id")??"";
    const kind=query.get("kind")==="cloud"?"cloud":"local";
    load({id,kind,revision:0}).then(record=>{
      setRevision(Number(query.get("revision")??record.revision));
      setChanges(query.get("changes")==="1");
      setData(record);
    }).catch(()=>fail(true));
  },[]);
  const selected=data?.versions.find(v=>v.revision===revision);
  if(failed || (data&&!selected)) return <section className="desk"><h1>Brief unavailable</h1>
    <p>Check the browser or account you used to save it. It may also have been deleted.</p>
    <a className="action" href={base+"/app/"}>Back to My briefs</a></section>;
  if(!data || !selected) return <p role="status">Opening your brief…</p>;
  const historical=data.revision!==revision;
  if(changes&&data.kind==="cloud"&&selected.state==="approved")
    return <ScopeReview project={{id:data.id,owner:data.owner,kind:data.kind,revision:data.revision}} version={selected}/>;
  return <div className="savedPage">
    <Review text={selected.snapshot.text} original={null} initial={{
      project:{id:data.id,kind:data.kind,owner:data.owner,revision:data.revision},
      snapshot:selected.snapshot,historical,revision,versions:data.versions
    }}/>
  </div>;
}
