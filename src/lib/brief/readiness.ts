import type {Gap} from "../review";

export const groups=[
  "Goal","Audience","Pages","Features","Content","Design","Timeline","Budget","Acceptance","Hosting"
] as const;
export type Group=typeof groups[number];
const rubric:Record<Group,[string,number,Gap[]]>={
  Goal:["Project goal",10,["Goal"]],
  Audience:["Audience",5,["Audience"]],
  Pages:["Deliverables & pages",15,["Deliverable","Pages","Page names"]],
  Features:["Features",15,["Features","Payment method","Complexity","Constraint"]],
  Content:["Content ownership",10,["Content","Copy owner"]],
  Design:["Design reference",10,["Design"]],
  Timeline:["Deadline",10,["Timeline"]],
  Budget:["Budget",10,["Budget"]],
  Acceptance:["Done criteria",10,["Acceptance"]],
  Hosting:["Hosting & upkeep",5,["Hosting"]]
};
export function readiness(pending:Gap[],excluded:Group[]=[]){
  const rows=groups.map(id=>{
    const [name,weight,decisions]=rubric[id];
    const blockers=decisions.filter(d=>pending.includes(d));
    return {id,name,weight,blockers,excluded:excluded.includes(id)};
  });
  const applicable=rows.filter(r=>!r.excluded);
  const settled=applicable.filter(r=>!r.blockers.length);
  const sum=(list:typeof rows)=>list.reduce((total,r)=>total+r.weight,0);
  const total=sum(applicable),earned=sum(settled);
  return {rows,total,earned,count:settled.length,applicable:applicable.length,
    score:total?Math.round(100*earned/total):null,
    skipped:rows.filter(r=>r.excluded).flatMap(r=>r.blockers)};
}
