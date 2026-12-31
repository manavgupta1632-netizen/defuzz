import { ArrowRight, BookOpen, CheckCircle2, CircleHelp, CircleDashed } from "lucide-react";

export default function Home(){
  return <section className="hero">
    <div>
      <p className="label"><span/> BriefReady &nbsp; / &nbsp; Project brief review</p>
      <h1>Fuzzy in,<br/><em>clear out.</em></h1>
      <p className="intro">Turn a messy client message into an editable brief. See what’s confirmed, what’s unclear and what to ask next.</p>
      <div className="row"><a className="button" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/app/new/"}>Open a new brief <ArrowRight size={19}/></a>
      <a className="action" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/app/sample/"}><BookOpen size={19}/> Try a sample</a></div>
    </div>
    <article className="paper">
      <div className="ribbon" aria-hidden="true"/>
      <p className="label">Sample &nbsp; / &nbsp; Bakery website</p>
      <blockquote>“We need a <mark>modern</mark> <mark className="green">five-page website</mark> for our bakery with a contact form. We’ll provide the photos. Can you launch it <mark>ASAP</mark>?”</blockquote>
      <div className="line yes"><CheckCircle2/> <strong>Confirmed</strong> <span>Five-page website</span></div>
      <div className="line maybe"><CircleHelp/> <strong>Unclear</strong> <span>What does “modern” mean?</span></div>
      <div className="line no"><CircleDashed/> <strong>Missing</strong> <span>Who writes the copy?</span></div>
    </article>
  </section>
}
