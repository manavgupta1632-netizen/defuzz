import {expect,test,type Page} from "@playwright/test";

async function start(page:Page,text:string){
  await page.goto(process.env.WORKSPACE_URL || "/app/new/");
  await page.getByLabel("Client request").fill(text);
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  await expect(page.getByLabel("Project brief")).toBeVisible();
}

for(const width of [390,1280]){
  test("F4 keyboard jumps to the second occurrence and back at "+width,async({page})=>{
    await page.setViewportSize({width,height:850});
    await start(page,"📚 Launch June 1. Launch June 8. Launch June 1. mail@test.invalid");
    const point=page.getByRole("button",{name:/Launch June 1/}).last();
    await point.focus();
    await point.press("Enter");
    await expect(page.locator("mark").nth(2)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(point).toBeFocused();
    await page.getByText("Reveal original on this device").click();
    await expect(page.locator(".raw")).toContainText("mail@test.invalid");
    await page.getByText("Hide original").click();
    await expect(page.locator(".raw")).toHaveCount(0);
    await expect(page.locator(".sourceText")).toContainText("[EMAIL_1]");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("Q26 change a status, keep the source, undo, and fill a gap",async({page})=>{
  const input="Five pages, contact form, no login. We supply photos by 5 May. Launch ASAP.";
  await start(page,input);
  const checklist=page.getByLabel("Checklist",{exact:true});
  const brief=page.getByLabel("Project brief");
  await page.getByRole("button",{name:"Edit Features"}).click();
  await page.getByRole("combobox",{name:"Status"}).selectOption("Unclear");
  await page.getByRole("button",{name:"Apply change"}).click();
  await expect(checklist).toHaveValue("[ ] Five pages");
  await expect(brief).toHaveValue(/Features — To be confirmed/);
  await expect(page.locator(".sourceText")).toHaveText(input);
  await page.getByRole("button",{name:"Undo"}).click();
  await expect(checklist).toHaveValue(/contact form/);
  await page.getByRole("button",{name:"Add Budget"}).click();
  await page.getByLabel("Budget wording").fill("₹32,000");
  await page.getByRole("button",{name:"Apply change"}).click();
  await expect(brief).toHaveValue(/32,000 .Added by you/);
  await expect(page.locator("mark")).toHaveCount(5);
});

test("Q28 Markdown download and print include only the current outputs",async({page},info)=>{
  await start(page,"Please build a website with a blog. private592@example.invalid");
  await page.getByText("Reveal original on this device").click();
  await page.getByLabel("Checklist",{exact:true}).fill("[ ] Edited deliverable");
  const pending=page.waitForEvent("download");
  await page.getByRole("button",{name:"Markdown"}).click();
  const file=await pending;
  const {readFile}=await import("node:fs/promises");
  const body=await readFile(await file.path(),"utf8");
  expect(file.suggestedFilename()).toBe("defuzz-brief.md");
  expect(body).toContain("Edited deliverable");
  expect(body).toContain("To be confirmed");
  expect(body).not.toMatch(/private592|EMAIL_1/);
  await page.evaluate(()=>{window.print=()=>document.body.dataset.printed="yes"});
  await page.getByRole("button",{name:"Print / PDF"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-printed","yes");
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".workspace")).toBeHidden();
  const printed=await page.locator("body").innerText();
  expect(printed).toContain("Edited deliverable");
  expect(printed).toContain("To be confirmed");
  expect(printed).not.toMatch(/private592|EMAIL_1|Reviewed copy/);
  const pdf=await page.pdf({path:info.outputPath("brief.pdf"),format:"A4"});
  expect(pdf.subarray(0,4).toString()).toBe("%PDF");
});

test("Q16 edit, copy each output, expand remaining questions and keep edits on a correction",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
      writeText:async(text:string)=>{document.body.dataset.copied=text}
    }});
  });
  await start(page,"Website with a blog. Launch ASAP.");
  const brief=page.getByLabel("Project brief");
  const questions=page.getByRole("textbox",{name:"Questions",exact:true});
  expect((await questions.inputValue()).split("\n")).toHaveLength(5);
  await page.getByRole("button",{name:"Edit Features"}).click();
  await page.getByLabel("Features wording").fill("News archive");
  await page.getByRole("button",{name:"Apply change"}).click();
  await expect(brief).toHaveValue(/News archive .Edited by you/);
  await expect(page.locator(".sourceText")).toContainText("blog");
  await expect(brief).toHaveValue(/To be confirmed/);
  await page.getByRole("button",{name:"Copy project brief"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-copied",await brief.inputValue());
  const tasks=page.getByLabel("Checklist",{exact:true});
  await tasks.fill("My custom checklist");
  await page.getByRole("button",{name:"Copy checklist"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-copied","My custom checklist");
  await questions.fill("What should we build?");
  await page.getByRole("button",{name:"Copy questions"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-copied","What should we build?");
  await page.getByText("Show remaining questions").click();
  await page.getByLabel("Additional questions").fill("Who will review?");
  await page.getByRole("button",{name:"Copy questions"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-copied","What should we build?\nWho will review?");
  await page.getByText("Show top five").click();
  await expect(questions).toHaveValue("What should we build?");
  await page.getByRole("button",{name:"Edit Features"}).click();
  await page.getByRole("combobox",{name:"Status"}).selectOption("Unclear");
  await page.getByRole("button",{name:"Apply change"}).click();
  await expect(tasks).toHaveValue("My custom checklist");
  await expect(page.getByText(/Review changed/).first()).toBeVisible();
});

test("Q16 denied clipboard selects the right text for manual copying",async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:{
    writeText:async()=>{throw new Error("denied")}
  }}));
  await start(page,"A website with payments");
  for(const name of ["project brief","checklist","questions"]){
    await page.getByRole("button",{name:"Copy "+name,exact:true}).click();
    const manual=page.getByLabel("Manual copy of "+name);
    await expect(manual).toBeFocused();
    const selection=await manual.evaluate((el:HTMLTextAreaElement)=>el.value.slice(el.selectionStart,el.selectionEnd));
    expect(selection).toBe(await manual.inputValue());
    expect(selection.length).toBeGreaterThan(0);
  }
});
