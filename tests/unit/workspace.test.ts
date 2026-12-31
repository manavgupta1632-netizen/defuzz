import {test,expect} from "vitest";
import {review} from "../../src/lib/review";
import {documentSections,empty,generate,markdown} from "../../src/lib/brief/workspace";

test("Q26 changing one status reflows the checklist without changing its evidence",()=>{
  const {items}=review("Five pages, contact form, no login. We supply photos by 5 May. Launch ASAP.");
  const point=items.find(p=>p.quote==="contact form")!;
  const state=generate(items,{[point.start]:{value:"contact form",status:"Unclear"}});
  expect(state.outputs.checklist).toBe("[ ] Five pages");
  expect(state.outputs.brief).toContain("Features — To be confirmed");
  expect(state.outputs.en).toMatch(/contact form/);
  expect(state.outputs.en).toMatch(/launch date/);
  expect(state.outputs.en.split("\n")).toHaveLength(5);
  expect(state.outputs.enMore).toMatch(/website copy/);
  expect(state.outputs.en).toMatch(/Which pages/);
  expect(state.outputs.en).toMatch(/finished/);
  expect(point.status).toBe("Confirmed");
});

test("manual changes never fabricate evidence or become anonymous facts",()=>{
  const {items}=review("Maybe add a blog.");
  const changes={
    [items[0].start]:{value:"News archive",status:"Confirmed" as const},
    "gap:Budget":{value:"500",status:"Confirmed" as const}
  };
  const {outputs,missing}=generate(items,changes);
  expect(outputs.brief).toContain("Budget — 500 (Added by you)");
  expect(missing).not.toContain("Budget");
  expect(outputs.checklist).toBe("[ ] News archive (Edited by you)");
  expect(items[0].quote).toBe("blog");
  expect(items).toHaveLength(1);
});

test("marking an extracted decision missing reopens it",()=>{
  const {items}=review("Website");
  const {outputs,missing}=generate(items,{0:{value:"Website",status:"Missing"}});
  expect(missing).toContain("Deliverable");
  expect(outputs.checklist).toBe("To be confirmed");
  expect(outputs.brief).not.toContain("Website");
});

test("Q28 only reviewed sections appear in Markdown, including manual drafts",()=>{
  const {outputs}=generate([],{});
  const sections=documentSections({...empty,edits:{checklist:{value:"<img>\n# title",base:"old"}}},outputs,"hi");
  const text=markdown(sections);
  expect(text).toContain("## Checklist (Edited by you)");
  expect(text).toContain("    <img>\n    # title");
  expect(text).toContain("To be confirmed");
  expect(text).toContain("Kya banana hai?");
  expect(text).not.toContain("What should we deliver?");
});
