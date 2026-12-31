import {test,expect,type Page} from "@playwright/test";
const startUrl=process.env.SHELF_TEST_URL||"/app/new/";
if(process.env.TEST_HOSTED==="1") test("hosted guest isolation and Google handoff",async({page,browser})=>{
  test.setTimeout(150000); page.setDefaultTimeout(15000);
  const second=await browser.newPage(); second.setDefaultTimeout(15000);
  const shelf=new URL("/app/",new URL(startUrl,"http://127.0.0.1:4199")).href;
  try{
    for(const p of [page,second]){
      await prepare(p);
      await p.getByRole("button",{name:"Save brief"}).click();
      await p.getByLabel("Brief title").fill(p===page?"Synthetic A":"Synthetic B");
      await p.getByRole("combobox",{name:"Storage"}).selectOption("cloud");
      await p.getByText("Save to cloud").click();
      await expect(p.getByText("Saved v1 · History")).toBeVisible({timeout:20000});
      await p.reload();
      await expect(p.locator(".sourceText")).toContainText("[EMAIL_1]",{timeout:15000});
    }
    await second.goto(page.url());
    await expect(second.getByText("Brief unavailable")).toBeVisible();
    await second.goto(shelf);
    await expect(second.getByText("Synthetic B")).toBeVisible();
    await expect(second.getByText("Synthetic A")).toHaveCount(0);
    const stale=await page.context().newPage();
    await stale.goto(page.url());
    await expect(stale.getByText("Save v2")).toBeVisible();
    for(const p of [page,stale]){
      await p.getByText("Save v2").click();
      await p.getByText("Save to cloud").click();
      await expect(p.getByText(p===page?/Saved v2/:/changed in another tab/)).toBeVisible({timeout:15000});
    }
    await stale.close();
    await page.goto(shelf);
    await page.route("https://accounts.google.com/**",route=>route.fulfill({body:"Consent boundary"}));
    await page.getByText("Link Google account").click();
    await expect.poll(()=>new URL(page.url()).hostname,{timeout:15000}).toBe("accounts.google.com");
  }finally{
    for(const p of [page,second]){
      await p.goto(shelf);
      await expect(p.getByRole("status")).not.toHaveText("Opening your shelf…",{timeout:15000});
      const button=p.getByRole("button",{name:p===page?"Delete Synthetic A":"Delete Synthetic B"});
      if(await button.count()){
        p.once("dialog",d=>d.accept());
        await button.click();
        await expect(p.getByText("Your shelf is empty")).toBeVisible();
      }
    }
    await second.close();
  }
});
async function prepare(page:Page){
  await page.goto(startUrl);
  await page.getByLabel("Client request").fill("A modern website for juniper824@example.invalid with a contact form.");
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  await expect(page.getByLabel("Project brief")).toBeVisible();
}
async function save(page:Page){
  await page.getByRole("button",{name:/^Save (brief|v\d+)$/}).click();
  await page.getByLabel("Brief title").fill("Juniper bakery");
  await page.getByText("Save in this browser").click();
}
test("Q25 no guest write before consent, including cancel and sensitive manual edits",async({page})=>{
  await prepare(page);
  await page.getByText("Save brief",{exact:true}).click();
  await expect(page.getByRole("dialog")).toContainText("Anyone using this browser");
  await page.getByText("Cancel",{exact:true}).click();
  expect(await page.evaluate(()=>indexedDB.databases())).toHaveLength(0);
  await page.getByLabel("Project brief").fill("send to flagged88@example.invalid");
  await save(page);
  await expect(page.getByRole("alert").filter({hasText:"Remove or mask"})).toBeVisible();
  expect(await page.evaluate(()=>indexedDB.databases())).toHaveLength(0);
});

test("Q17 explicit save, reload, stale tab, historical copy and confirmed deletion",async({page,context})=>{
  test.setTimeout(100000);
  await prepare(page);
  await page.getByLabel("Checklist",{exact:true}).fill("Version one");
  await save(page);
  await expect(page.getByText("Saved v1 · History")).toBeVisible();
  const saved=page.url();
  expect(saved).toContain("/app/saved/");
  await page.reload();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Version one");
  await expect(page.locator(".sourceText")).toContainText("[EMAIL_1]");
  await expect(page.getByText("Reveal original on this device")).toHaveCount(0);
  expect(JSON.stringify(await context.storageState({indexedDB:true}))).not.toContain("juniper824");
  const other=await context.newPage();
  await other.goto(saved);
  await expect(other.getByLabel("Checklist",{exact:true})).toHaveValue("Version one");
  await page.getByLabel("Checklist",{exact:true}).fill("Version two");
  await save(page);
  await expect(page.getByText("Saved v2 · History")).toBeVisible();
  await expect(page.getByText("Juniper bakery · Version 2 · Version history")).toBeVisible();
  await page.getByLabel("Checklist",{exact:true}).fill("Unsaved note");
  await page.getByRole("button",{name:"Saved v2 · History"}).click();
  await expect(page.getByRole("link",{name:/Version 2 · draft/})).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  page.once("dialog",d=>d.dismiss());
  await page.getByRole("link",{name:/Version 1 · draft/}).click();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Unsaved note");
  await other.getByLabel("Checklist",{exact:true}).fill("Stale draft");
  await save(other);
  await expect(other.getByText(/changed in another tab/)).toBeVisible();
  await other.getByText("Cancel",{exact:true}).click();
  await expect(other.getByLabel("Checklist",{exact:true})).toHaveValue("Stale draft");
  await other.close();
  await page.getByRole("link",{name:"My briefs"}).click();
  await page.getByText("Juniper bakery").click();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Version two");
  await page.locator(".versions summary").click();
  await page.getByRole("link",{name:/Version 1 · draft/}).click();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Version one");
  await expect(page.getByText("Save brief",{exact:true})).toBeVisible();
  await page.getByText("Save brief",{exact:true}).click();
  await page.getByLabel("Brief title").fill("Bakery copy");
  await page.getByText("Save in this browser").click();
  await expect(page.getByText("Bakery copy · Version 1 · Version history")).toBeVisible();
  await expect(page.getByText(/Viewing a snapshot/)).toHaveCount(0);
  await page.locator(".versions summary").click();
  await expect(page.locator(".versions a")).toHaveCount(1);
  await page.getByRole("link",{name:"My briefs"}).click();
  page.once("dialog",d=>d.accept());
  await page.getByRole("button",{name:"Delete Bakery copy"}).click();
  await expect(page.getByText("Bakery copy")).toHaveCount(0);
  const discard=page.getByRole("button",{name:"Delete Juniper bakery"});
  page.once("dialog",d=>d.dismiss());
  await discard.click();
  await expect(discard).toBeVisible();
  page.once("dialog",d=>d.accept());
  await discard.click();
  await expect(page.getByText("Your shelf is empty")).toBeVisible();
  await page.goto(saved);
  await expect(page.getByText("Brief unavailable")).toBeVisible();
});
