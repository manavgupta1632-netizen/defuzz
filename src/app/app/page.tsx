"use client";

import {BookOpen,Plus,Trash2} from "lucide-react";
import {useEffect,useState} from "react";
import {address,base,localList,remove,type ShelfEntry} from "@/lib/db/projects";
import {configured} from "@/components/SaveBrief";

export default function Library(){
  const [books,setBooks]=useState<ShelfEntry[]>([]);
  const [status,setStatus]=useState("Opening your shelf…");
  const [session,setSession]=useState<"guest"|"linked"|"none">("none");
  useEffect(()=>{
    let active=true;
    async function refresh(){
      let local:ShelfEntry[]=[],cloud:ShelfEntry[]=[];
      const errors:string[]=[];
      try{local=await localList()}catch{errors.push("Browser storage unavailable.")}
      if(configured){
        try{
          const api=await import("@/lib/db/cloud");
          const user=await api.account();
          if(user) cloud=await api.cloudList();
          if(active) setSession(!user?"none":user.is_anonymous?"guest":"linked");
        }catch{errors.push("Could not load cloud briefs. Check your account and connection.")}
      }
      if(active){
        setBooks([...local,...cloud].sort((a,b)=>b.updated.localeCompare(a.updated)));
        setStatus(errors.join(" "));
      }
    }
    void refresh();
    window.addEventListener("focus",refresh);
    return ()=>{active=false;window.removeEventListener("focus",refresh)};
  },[]);

  async function discard(entry:ShelfEntry){
    if(!confirm("Delete “"+entry.title+"” and every saved version? This cannot be undone.")) return;
    try{await remove(entry);setBooks(list=>list.filter(item=>item.id!==entry.id || item.kind!==entry.kind))}
    catch{setStatus("Could not delete this brief. Refresh to check for a newer version.")}
  }
  async function auth(){
    try{
      const api=await import("@/lib/db/cloud");
      if(session==="linked"){await api.logout();window.location.reload()}
      else await api.google();
    }catch{setStatus("Could not complete the account change. Check your session and try again.")}
  }

  return <section className="desk shelf">
    <p className="label"><BookOpen/> My briefs</p>
    <h1>{!books.length&&!status?"Your shelf is empty":"Your bookshelf"}</h1>
    <p>Browser copies stay in this profile until deleted or site data is cleared.</p>
    <div className="row"><a className="button" href={base+"/app/new/"}><Plus size={18}/>Open a new brief</a>
    {configured && <button className="action" onClick={auth}>{session==="guest"?"Link Google account":session==="linked"?"Sign out":"Sign in with Google"}</button>}</div>
    <p role="status">{status}</p>
    {books.map(book=><div className="bookRow" key={book.kind+book.id}>
      <a href={address(book)}><strong>{book.title}</strong>
        <small>{book.kind==="local"?"This browser":"Cloud"} · Version {book.revision} · {new Date(book.updated).toLocaleDateString()}</small>
      </a>
      <button className="action" aria-label={"Delete "+book.title} onClick={()=>discard(book)}><Trash2 size={17}/></button>
    </div>)}
  </section>;
}
