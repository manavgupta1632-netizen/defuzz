export type Scope={title:string;revision:number;brief:string;checklist:string;pending:string[]};

export default function SignoffSheet({scope}:{scope:Scope}){
  return <article className="sealSheet">
    <p className="label">Project scope · Version {scope.revision}</p>
    <h2>{scope.title}</h2>
    <h3>Project brief</h3><p>{scope.brief}</p>
    <h3>Checklist</h3><p>{scope.checklist}</p>
    <section className="openItems">
      <h3>Outstanding decisions ({scope.pending.length})</h3>
      {scope.pending.length?<><ul>{scope.pending.map((item,i)=><li key={i}>{item}</li>)}</ul>
      <p>These items stay open even if you approve this version.</p></>:<p>No open items recorded. Check the wording before approving.</p>}
    </section>
  </article>;
}
