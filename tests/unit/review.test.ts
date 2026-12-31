import {test,expect} from "vitest";
import {review} from "../../src/lib/review";
import {sample} from "../../src/data/sample";

test("quotes are exact and linked to original offsets",()=>{
 const {items}=review(sample);
 expect(items.filter(i=>i.unclear).map(i=>i.quote)).toEqual(["modern","ASAP"]);
 expect(items.filter(i=>!i.unclear).map(i=>i.quote)).toContain("contact form");
 for(const {quote,start} of items) expect(sample.slice(start,start+quote.length)).toBe(quote);
});
test("unresolved wording does not enter the checklist",()=>{
 for(const text of ["Maybe a blog","No login needed","five pages or seven pages","ASAP","We might need payments"]){
   expect(review(text).items.every(i=>i.unclear)).toBe(true);
 }
});
test("unknown wording has no invented details",()=>{
 const {items,questions}=review("Hi there!");
 expect(items).toEqual([]);
 expect(questions.length).toBeGreaterThan(0);
});
test("photo ownership does not determine copy ownership",()=>{
 expect(review(sample).missing).toContain("Copy owner");
});
test("missing decisions and vague wording stay distinct",()=>{
 const {items,missing}=review("Build a modern website quickly");
 expect(items.filter(i=>i.unclear).map(i=>i.quote)).toEqual(["modern","quickly"]);
 expect(missing).toEqual(["Pages","Features","Content","Acceptance","Budget"]);
});
