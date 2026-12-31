import {it,expect} from "vitest";
import {review} from "../../src/lib/review";
import {generate} from "../../src/lib/brief/workspace";

it("Q07 preserves mixed-language quotes while writing the English brief",()=>{
  const text="📚 Website chahiye, paanch pages. Payment bhi ho. Content main dungi. Login nhi chahiye. Blog mat lagana.";
  const {items}=review(text);
  for(const item of items)expect(text.slice(item.start,item.end)).toBe(item.quote);
  const {outputs,pending}=generate(items,{});
  expect(outputs.brief).toContain("Pages — 5 pages");
  expect(outputs.brief).toContain("I will provide Content");
  expect(outputs.brief).toContain("Exclude Login");
  expect(outputs.brief).toContain("Exclude Blog");
  expect(outputs.brief).not.toMatch(/chahiye|bhi ho|dungi|paanch/);
  expect(outputs.checklist).not.toMatch(/login|blog/i);
  expect(pending).toContain("Payment method");
  expect(outputs.hi).toContain("Kaunsa payment method");
});
it.each(["Shayad blog chahiye","Login mat add karna","Payment nahin","Kal tak","Kya payment bhi ho?","Blog ya login","Agar ho sake toh search"])("Q07 keeps %s open",text=>{
  const {items}=review(text);
  expect(items.length).toBeGreaterThan(0);
  expect(items.every(i=>i.unclear)).toBe(true);
});
it("Q07 recognizes equivalent bilingual page counts",()=>{
  expect(review("Paanch pages. Five pages.").items.map(i=>i.unclear)).toEqual([false,false]);
});
