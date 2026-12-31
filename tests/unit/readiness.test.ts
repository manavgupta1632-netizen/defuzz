import {it,expect} from "vitest";
import {review} from "../../src/lib/review";
import {generate} from "../../src/lib/brief/workspace";
import {groups} from "../../src/lib/brief/readiness";
import {gold} from "../requests/gold";

const points=review("Website. 2 pages: Home, About. Contact form.").items;
it("Q21 renormalizes applicable weight, excludes questions and handles an empty rubric",()=>{
  expect(generate(points,{}).report).toMatchObject({score:30,count:2,applicable:10});
  const result=generate(points,{},["Budget"]);
  expect(result.report).toMatchObject({score:33,count:2,applicable:9});
  expect(result.outputs.en+result.outputs.enMore).not.toMatch(/budget/i);
  expect(generate(points,{},[...groups]).report.score).toBeNull();
  expect(generate(points,{},[...groups]).pending).toEqual([]);
  expect(generate(review(gold[1].input).items,{}).report.score).toBe(100);
});
it("Q21 recomputes on edits, new subquestions and approved replies",()=>{
  expect(generate(points,{[points[2].start]:{status:"Unclear",value:"Contact form"}}).report.score).toBe(15);
  const added={"gap:Features":{status:"Confirmed" as const,value:"Payments"}};
  expect(generate([],added).report.score).toBe(0);
  expect(generate([],{...added,"gap:Payment method":{replyId:crypto.randomUUID(),status:"Confirmed",value:"UPI"}}).report.score).toBe(15);
  expect(generate(review(gold[6].input).items,{}).report.score).toBe(0);
});
