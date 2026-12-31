import {test, expect} from "vitest";
import {core,gold} from "../requests/gold";
import {review} from "../../src/lib/review";

for(const entry of gold){
  test(entry.id+" exact claims, labels, omissions and offsets",()=>{
    const {items,missing}=review(entry.input);
    const covered=[...entry.yes,...entry.open].map(([category])=>category);
    const absent=core.filter(category=>!covered.includes(category));
    expect(items.filter(i=>!i.unclear).map(i=>[i.category,i.quote])).toEqual(entry.yes);
    expect(items.filter(i=>i.unclear).map(i=>[i.category,i.quote])).toEqual(entry.open);
    expect([...missing].sort()).toEqual([...absent,...entry.gaps??[]].sort());
    let cursor=0;
    for(const item of items){
      expect(item.start).toBeGreaterThanOrEqual(cursor);
      expect(entry.input.slice(item.start,item.end)).toBe(item.quote);
      expect(item.status).toBe(item.unclear?"Unclear":"Confirmed");
      cursor=item.end;
    }
  });
}
test("Q02 fully stated request has no redundant questions",()=>{
  expect(review(gold[1].input).questions).toEqual([]);
});
test("Q04 confirmed exclusions never enter the deliverable checklist",()=>{
  expect(review("No login needed").checklist).toEqual([]);
  expect(review("Login is not required. Add online booking.").checklist).toEqual(["online booking"]);
});
test("Q05 raises complexity without assuming a gateway",()=>{
  const {questions,checklist}=review(gold[4].input);
  expect(questions.join(" ")).toContain("stay simple");
  expect(checklist).toEqual(["site","payments","accounts"]);
});
test("Q07 ranked questions have matching Roman Hindi alternatives",()=>{
  const {input}=gold[6];
  const en=review(input),hi=review(input,"hi");
  expect(en.items).toEqual(hi.items);
  expect(en.questions.slice(0,2)).toEqual(["Which pages should we include?","Which payment method should the site support?"]);
  expect(hi.questions[1]).toBe("Kaunsa payment method chahiye?");
  expect(hi.questions).toHaveLength(en.questions.length);
});
