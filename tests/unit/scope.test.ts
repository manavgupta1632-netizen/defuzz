import {expect,it} from "vitest";
import {compare,revise} from "../../src/lib/brief/scope";

const base={brief:"Pages — Five pages\nFeatures — Online payments",checklist:"[ ] 5 pages\n[ ] Online payments"};
const mixed="Eight instead of five, remove payments, add booking, maybe a blog";
it("Q13 recognizes equivalent counts and synonyms without a draft",()=>{
  const rows=compare(base,"5 pages and payment gateway");
  expect(rows.map(r=>r.kind)).toEqual(["Covered","Covered"]);
  expect(revise(base,"5 pages and payment gateway",rows,[])).toBeNull();
});
it("Q14 preserves omitted work",()=>{
  const text="Add a dark design";
  const rows=compare(base,text);
  expect(rows.some(r=>r.kind==="Removed")).toBe(false);
  expect(revise(base,text,rows,[0])?.brief).toContain("Online payments");
});
it("Q15 binds every decision to the original and exact follow-up",()=>{
  const rows=compare(base,mixed);
  expect(rows.map(r=>r.kind)).toEqual(["Changed","Removed","Added","Unclear"]);
  for(const r of rows)expect(mixed.slice(r.start,r.start+r.quote.length)).toBe(r.quote);
  expect(rows[1].old).toContain("brief:1");
  expect(()=>revise(base,mixed,[{...rows[0],old:["brief:7"]}],[0])).toThrow();
  expect(()=>revise(base,mixed+"!",rows.map(r=>({...r,quote:"fabricated"})),[0])).toThrow();
});
it("Q20 applies only chosen edits in one copy",()=>{
  const rows=compare(base,mixed);
  expect(revise(base,mixed,rows,[])).toBeNull();
  const next=revise(base,mixed,rows,[0,1])!;
  for(const field of [next.brief,next.checklist]){
    expect(field).toMatch(/8 pages/i);
    expect(field).not.toMatch(/payment|booking|blog|five/i);
  }
  expect(base.brief).toContain("Five pages");
  expect(()=>revise(base,mixed,rows,[3])).toThrow();
});
it.each(["Remove payments badge","5 to 8 pages","Do not remove payments","Remove payments?","5 or 8 pages","Maybe add booking","Remove blog","Don't add booking","Change payments to cash"])("keeps uncertain instructions open: %s",text=>{
  expect(compare(base,text).every(r=>r.kind==="Unclear")).toBe(true);
});
