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
 for(const text of ["Maybe a blog","five pages or seven pages","ASAP","We might need payments"]){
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
 expect(missing).toEqual(expect.arrayContaining(["Pages","Features","Content","Acceptance","Budget"]));
});

test("meeting and asset dates stay separate from the launch",()=>{
  for(const phrase of ["Call tomorrow.","We will send photos next week.","Meeting soon."]){
    expect(review(phrase).items.some(i=>i.category==="Timeline")).toBe(false);
  }
});
test("alternative dates, invalid dates and qualified amounts require clarification",()=>{
  for(const phrase of ["Launch June 1 or June 8.","Launch on 2027-02-30.","Launch by 31 February.","Budget around ₹45,000."]){
    const {items}=review(phrase);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every(i=>i.unclear)).toBe(true);
  }
  expect(review("Launch June 1 or June 8.").items.map(i=>i.quote)).toEqual(["Launch June 1","June 8"]);
});
test("related exclusions never appear as deliverables",()=>{
  for(const phrase of ["No login or blog.","Without checkout.","We don't want login.","Login isn't needed.","Can we add payments?"]){
    expect(review(phrase).checklist).toEqual([]);
  }
});
test("structured labels do not absorb the next line",()=>{
  const result=review("Goal: collect leads\nAudience: homeowners\nNo login needed\nAdd a blog");
  expect(result.items.map(i=>i.quote)).toEqual(["Goal: collect leads","Audience: homeowners","No login needed","blog"]);
  expect(result.checklist).toEqual(["blog"]);
});
test("equivalent page counts agree; conflicting owners do not",()=>{
  expect(review("Five pages. 5 pages.").items.every(i=>!i.unclear)).toBe(true);
  expect(review("We supply photos. You supply photos.").items.every(i=>i.unclear)).toBe(true);
});

test("ranges and queries cannot become fixed commitments",()=>{
  for(const phrase of ["5–7 pages","3 to 5 pages","Is a blog necessary?","Do we need checkout?","Budget ₹5000–7000","Budget ₹20k to ₹30k"]){
    const {items}=review(phrase);
    expect(items.length,phrase).toBeGreaterThan(0);
    expect(items.every(i=>i.unclear),phrase).toBe(true);
  }
});
test("privacy labels are not website requirements",()=>{
  expect(review("Email [EMAIL_1] and pay [UPI_1].").items).toEqual([]);
});
test("conflicting payment wording requires clarification",()=>{
  expect(review("Add payments. No payment needed.").items.every(i=>i.unclear)).toBe(true);
});
