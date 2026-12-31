import {test,expect,type Page} from "@playwright/test";
const startUrl=process.env.SHELF_TEST_URL||"/app/new/";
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
  await other.getByLabel("Checklist",{exact:true}).fill("Stale draft");
  await save(other);
  await expect(other.getByText(/changed in another tab/)).toBeVisible();
  await other.getByText("Cancel",{exact:true}).click();
  await expect(other.getByLabel("Checklist",{exact:true})).toHaveValue("Stale draft");
  await other.close();
  await page.getByRole("link",{name:"My briefs"}).click();
  await page.getByText("Juniper bakery").click();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Version two");
  await page.locator("summary").click();
  await page.getByRole("link",{name:/Version 1 · draft/}).click();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Version one");
  await expect(page.getByText("Save brief",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:"My briefs"}).click();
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
