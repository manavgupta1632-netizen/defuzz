import {expect,type Page} from "@playwright/test";

export async function demo(page:Page,mobile:Page,root:string,fixture?:(text:string)=>Promise<void>){
  for(const p of [page,mobile])p.setDefaultTimeout(20000);
  const title="Q21 synthetic "+crypto.randomUUID().replace(/\d/g,n=>String.fromCharCode(103+Number(n)));
  const score=page.locator(".readiness summary strong");
  let rawSent=false;
  page.on("request",req=>{if(req.postData()?.includes("202 555 0147"))rawSent=true});
  await page.goto(root+"/app/new/");
  await page.getByText("Try Hinglish sample").click();
  await page.getByText("Check privacy").click();
  const preview=await page.getByLabel("Masked preview").inputValue();
  expect(preview).toContain("[PHONE_1]");
  if(fixture)await fixture(preview);
  await page.getByText("Review request").click();
  await page.locator(".cite").filter({hasText:"5 pages"}).click();
  await expect(page.locator("mark.chosen")).toHaveText("5 pages");
  await expect(score).toHaveText("0%");
  await expect(page.getByLabel("Project brief",{exact:true})).toHaveValue(/Exclude Login/);
  await page.getByRole("button",{name:"Hinglish",exact:true}).click();
  await page.getByRole("button",{name:"Save brief"}).click();
  await page.getByLabel("Brief title").fill(title);
  await page.getByRole("combobox",{name:"Storage"}).selectOption("cloud");
  await page.getByText("Save to cloud").click();
  if(fixture){
    await expect(page.locator("dialog [role=alert]")).toContainText("Storage unavailable",{timeout:15000});
    await expect(page.getByLabel("Brief title")).toHaveValue(title);
    await page.getByText("Save to cloud").click();
  }
  await expect(page.getByText(/Saved v1/)).toBeVisible({timeout:20000});
  try{
    await page.getByText("Send questions · saved v1").click();
    await page.getByLabel("Budget kitna hai?").check();
    await page.getByText("Create link (1/10)").click();
    await mobile.goto(await page.getByLabel("Private question link").inputValue());
    await expect(mobile.locator("textarea")).toHaveCount(1,{timeout:15000});
    await mobile.locator("textarea").fill("INR 25000");
    await mobile.getByText("Preview masked answers").click();
    await mobile.getByText("Send answers once").click();
    await expect(mobile.getByText("Replies delivered")).toBeVisible({timeout:15000});
    await expect(page.getByText("Review client replies")).toBeVisible({timeout:25000});
    await expect(score).toHaveText("0%");
    await page.locator(".reply select").selectOption("accept");
    await page.getByText("Apply review").click();
    await page.getByText("Open the new version").click();
    await expect(page.locator(".versions a")).toHaveCount(2,{timeout:15000});
    await expect(score).toHaveText("10%",{timeout:15000});
    await page.getByText("Preview for approval · v2").click();
    await page.getByText("Create approval link").click();
    await mobile.goto(await page.getByLabel("Private approval link").inputValue());
    await expect(mobile.locator(".sealSheet")).toContainText("INR 25000",{timeout:15000});
    await mobile.getByLabel("Approve version 2").check();
    await mobile.getByLabel("Type your name").fill("Demo Client");
    await mobile.getByRole("checkbox").check();
    await mobile.getByText("Confirm approval").click();
    await expect(page.getByText("Compare a follow-up")).toBeVisible({timeout:25000});
    await page.getByText("Compare a follow-up").click();
    await page.getByLabel("Client request").fill("Also add online booking");
    await page.getByText("Check privacy").click();
    await page.getByText("Review request").click();
    await page.getByRole("button",{name:"Accept",exact:true}).click();
    await page.getByText("Create draft · 1 accepted").click();
    await expect(page.getByLabel("Project brief",{exact:true})).toHaveValue(/online booking/,{timeout:15000});
    await page.getByText("Scope decisions · from v2").click();
    await page.getByText("View original approval").click();
    await expect(page.locator(".sealSheet")).toContainText("INR 25000",{timeout:15000});
    await expect(page.locator(".sealSheet")).not.toContainText("online booking");
    expect(rawSent).toBe(false);
  }finally{
    if(root){
      await page.goto(root+"/app/");
      page.once("dialog",d=>d.accept());
      await page.getByRole("button",{name:"Delete "+title,exact:true}).click();
      await expect(page.getByText("Your shelf is empty")).toBeVisible({timeout:15000});
    }
  }
}
