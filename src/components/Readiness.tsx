import type {Group,readiness} from "@/lib/brief/readiness";

export default function Readiness({report,change}:{report:ReturnType<typeof readiness>;change?:(next:Group[])=>void}){
  const {score,rows,earned,total,count,applicable}=report;
  const excluded=rows.filter(r=>r.excluded).map(r=>r.id);
  return <details className="readiness">
    <summary data-review-start>
      <strong>{score===null?"N/A":score+"%"}</strong>
      <span aria-live="polite">Brief readiness · {count}/{applicable} settled · {excluded.length} excluded</span>
      <span className="ticks" aria-hidden>{rows.map(r=><i key={r.id} style={{flexGrow:r.weight}}
        className={r.excluded?"skip":r.blockers.length?"open":"settled"}/>)}</span>
    </summary>
    <p>{earned} of {total} applicable points. Each group needs all its decisions settled. This measures structured evidence only. Editing the final wording alone leaves the score unchanged.</p>
    {change&&<p>Mark irrelevant groups N/A to exclude them from scoring and generated questions. Check any hand-edited text separately.</p>}
    {rows.map(r=><div key={r.id} className="criterion">
      <span><b>{r.name} · {r.weight} pts</b><small>{r.excluded?"Excluded":r.blockers.length?"Open · "+r.blockers.join(", "):"Settled"}</small></span>
      {change&&<label><input type="checkbox" aria-label={"Exclude "+r.name} checked={r.excluded}
        onChange={()=>change(r.excluded?excluded.filter(id=>id!==r.id):[...excluded,r.id])}/> N/A</label>}
    </div>)}
  </details>;
}
