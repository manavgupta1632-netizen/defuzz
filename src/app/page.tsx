"use client";

import {useState} from "react";
import {ArrowRight, ArrowLeft, BookOpen, CheckCircle2, CircleHelp, CircleDashed} from "lucide-react";

function Thread(){
  return <svg className="thread" viewBox="0 0 240 62" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
    <path d="M3 39C30 43 58 1 33 9S10 63 49 47 73 4 43 16 9 43 33 52 71 34 55 16 6 34 23 43 83 30 58 10 26 46 50 53 71 10 39 23 32 47 61 41 76 19 58 21 46 59 70 45 88 21 76 23 74 48 99 36"/>
    <path stroke="#b44722" d="M99 36C133 14 132 48 154 36S159 13 154 23 170 46 195 26"/>
    <path stroke="#b44722" strokeLinejoin="round" d="m192 23 41-15-16 34-9-13-7 6 1-9zM202 26l31-18-25 21"/>
  </svg>
}

function Bakery(){
  return <svg aria-hidden="true" viewBox="0 0 280 118" className="bakery" fill="none" stroke="#61432c" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
    <path d="M10 110q130-3 260 0M37 114h168m11 0h29M66 109V25h148v84M61 24V19h158v5zM69 17V9h143v8M75 7h131M71 106V30h138v76z"/>
    <path d="M72 34h137l13 23H58z" fill="#f6e6c9"/>
    {Array.from({length:11},(_,i)=>{
      const x=72+i*12.45,y=58+i*14.9;
      return <path key={i} fill={i%2?"#f9eed7":"#c56a43"} d={`M${x} 34h12.45L${y+14.9} 57v3q-7.45 9-14.9 0v-3z`}/>;
    })}
    <path d="M59 57h162M81 66v32h78V66M81 91h78m-39 0V65M78 99h84M167 109V66m33 0v43m-29-3V68h25v38zM172 92h23M176 96h15v7h-15zM176 75l5-5m-5 10 9-9M85 74l6-6m-6 11 10-10m40 6 7-7m-7 12 10-10"/>
    <text x="140" y="17" stroke="none" fill="#58361f" textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize="10" letterSpacing="3">BAKERY</text>
    <path d="M86 90q-1-11 13-11t14 11m-21-9 4 5m3-6 4 5m21 5q1-9 8-5 3-9 10-3 9-2 11 8m-13-7-3 4M35 91h21l-3 18H39zM44 91q-14-37 0-23l3 15q3-28 8-15t-8 22q-29-19-17-17t14 18M47 91q18-22 14-9zM229 106h18l-4-29h-19l-5 29h9l6-29m0 6h7m-8 5h7m-9 6h9M75 103h88M30 42l11 4m-3-17 8 9m3-14 3 9m173 3 6-8m0 14 8-3"/>
  </svg>
}

export default function Home(){
  const [turns,turn]=useState(0);
  const turned=turns%2===1;
  return <section className="hero binding">
    <div className="leaf titlepage">
      <p className="running">BriefReady <span>Project brief review</span></p>
      <div className="titlecopy">
        <Thread/>
        <h1>Fuzzy in,<br/><em>clear out.</em></h1>
        <p className="intro">Turn a messy client message into an editable brief. See what’s confirmed, what’s unclear and what to ask next.</p>
        <div className="row">
          <a className="button" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/app/new/"}>Open a new brief <ArrowRight size={18}/></a>
          <a className="action" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/app/sample/"}><BookOpen size={18}/> Try a sample</a>
        </div>
      </div>
      <span className="folio" aria-hidden="true">1</span>
    </div>
    <article className="leaf example">
      <div className="ribbon" aria-hidden="true"/>
      <p className="running">Worked example</p>
      <div className="examplecopy" aria-live="polite">
        <Bakery/>
        <h2>Bakery website</h2>
        <div key={turns} className={turns ? "turn" : undefined}>
          {turned ? <>
            <p className="ask">Questions for the client</p>
            <ol>{["Which five pages do you need?","Is there a site that captures the look you have in mind?","Who will write the copy for each page?","What date should the site go live?"].map(q=><li key={q}>{q}</li>)}</ol>
          </> : <>
            <blockquote>“We need a <mark>modern</mark> <mark className="green">five-page website</mark> for our bakery with a contact form. We’ll provide the photos. Can you launch it <mark>ASAP</mark>?”</blockquote>
            <div className="line yes"><CheckCircle2/> <strong>Confirmed</strong> <span>Five-page website</span></div>
            <div className="line maybe"><CircleHelp/> <strong>Unclear</strong> <span>What does “modern” mean?</span></div>
            <div className="line no"><CircleDashed/> <strong>Missing</strong> <span>Who writes the copy?</span></div>
          </>}
        </div>
      </div>
      <span className="folio" aria-hidden="true">{turned?3:2}</span>
      <button className="flip" onClick={()=>turn(n=>n+1)}>{turned?<><ArrowLeft size={16}/> Back to review</>:<>See questions <ArrowRight size={16}/></>}</button>
    </article>
  </section>
}
