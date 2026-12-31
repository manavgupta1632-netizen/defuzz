import {BookOpen, Plus} from "lucide-react";
export default function Library(){
  return <section className="desk"><p className="label">My briefs</p><BookOpen size={44}/>
    <h1>Your shelf is empty</h1><p>This preview keeps drafts in the current tab only. Copy your work before leaving the editor.</p>
    <a className="button" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/app/new/"}><Plus size={18}/>Open a new brief</a></section>
}
