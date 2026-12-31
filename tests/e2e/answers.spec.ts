import {test,expect} from "@playwright/test";
if(process.env.TEST_HOSTED==="1")test("Q11 Q18 Q27 isolated mobile answers and owner review",async({page,browser})=>{
  test.setTimeout(210000);
  page.setDefaultTimeout(18000);
  const client=await browser.newPage({viewport:{width:390,height:844}});
  const marker="private7829";
  let leaked=false;
  client.on("request",request=>{
    if([request.url(),request.postData(),JSON.stringify(request.headers())].join(" ").includes(marker))leaked=true;
  });
  client.setDefaultTimeout(18000);
  const root=process.env.ANSWER_URL||"http://127.0.0.1:4199";
  await page.goto(root+"/app/new/");
  await page.getByLabel("Client request").fill("A modern website with a blog for SyntheticSecret. Four pages.");
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  await page.getByRole("button",{name:"Edit Pages"}).click();
  await page.getByLabel("Pages wording").fill("Five pages");
  await page.getByRole("combobox",{name:"Status"}).selectOption("Unclear");
  await page.getByRole("button",{name:"Apply change"}).click();
  await page.getByLabel("Checklist",{exact:true}).fill("Owner checklist");
  await page.getByRole("button",{name:"Save brief"}).click();
  await page.getByLabel("Brief title").fill("Synthetic CP06");
  await page.getByRole("combobox",{name:"Storage"}).selectOption("cloud");
  // Commit the first request, then simulate losing the response on the network.
  const ids:string[]=[];
  await page.route("**/rpc/save_brief*",async route=>{
    ids.push(route.request().postDataJSON().p_id);
    if(ids.length!==1)return route.continue();
    const response=await route.fetch();
    if(!response.ok())return route.fulfill({response});
    await route.abort("connectionreset");
  });
  await page.getByText("Save to cloud").click();
  try{
    await expect(page.getByText(/Storage unavailable/)).toBeVisible({timeout:25000});
    await page.getByText("Save to cloud").click();
    await expect(page.getByText("Saved v1 · History")).toBeVisible({timeout:25000});
    expect(ids).toEqual([ids[0],ids[0]]);
    await expect(page.getByText("Send questions · saved v1")).toBeVisible({timeout:15000});
    await page.getByRole("button",{name:"Save v2",exact:true}).click();
    await page.getByText("Save to cloud").click();
    await page.getByText("Send questions · saved v2").click();
    await expect(page.getByText("Send questions · saved v1")).toHaveCount(0);
    const checks=page.locator(".mail input[type=checkbox]");
    await checks.nth(0).check();
    await checks.nth(1).check();
    async function issue(){
      await page.getByText(/Create link/).click();
      const link=await page.getByLabel("Private question link").inputValue();
      await client.goto(link);
      await expect(client.locator("textarea")).toHaveCount(2,{timeout:18000});
      expect(client.url().includes("#")).toBe(false);
      await expect(client.locator("body")).not.toContainText("SyntheticSecret");
      expect(await client.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      return link;
    }
    const link=await issue();
    await client.getByLabel(/How many pages/).fill("soon "+marker+"@example.invalid");
    await client.getByLabel("Not sure").last().check();
    await client.getByText("Preview masked answers").click();
    await expect(client.getByLabel(/How many pages/)).toHaveValue("soon [EMAIL_1]");
    await client.getByText("Send answers once").click();
    await expect(client.getByText("Replies delivered")).toBeVisible({timeout:15000});
    await client.goto(link);
    await expect(client.getByText("Link unavailable")).toBeVisible({timeout:15000});
    await expect(page.getByText("Review client replies")).toBeVisible({timeout:30000});
    await expect(page.getByText("Client · soon [EMAIL_1]")).toBeVisible();
    expect(leaked).toBe(false);
    await expect(page.locator('.reply option[value=accept]')).toHaveCount(0);
    for(const select of await page.locator(".reply select").all())await select.selectOption("ask");
    await page.getByText("Apply review").click();
    await expect(page.getByText(/Selected for a new link/)).toBeVisible({timeout:15000});
    await client.goto("about:blank");
    await issue();
    await client.locator("textarea").first().fill("Seven pages");
    await client.getByLabel("Not sure").last().check();
    await client.getByText("Preview masked answers").click();
    await client.getByText("Send answers once").click();
    await expect(client.getByText("Replies delivered")).toBeVisible({timeout:15000});
    await expect(page.getByText("Client · Seven pages")).toBeVisible({timeout:30000});
    await expect(page.getByText("Saved · Five pages")).toBeVisible();
    await page.locator(".reply").filter({hasText:"Seven pages"}).locator("select").selectOption("accept");
    await page.locator(".reply").filter({hasText:"Not sure"}).locator("select").selectOption("reject");
    await page.getByText("Apply review").click();
    await page.getByText("Open the new version").click();
    await expect(page.locator("blockquote")).toContainText("Seven pages",{timeout:15000});
    await expect(page.getByLabel("Project brief")).toHaveValue(/Seven pages .Client reply/);
    await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue("Owner checklist");
  }finally{
    await client.close();
    await page.goto(root+"/app/");
    for(const id of new Set(ids)){
      const row=page.locator(".bookRow").filter({has:page.locator('a[href*="id='+id+'"]')});
      await expect(row).toHaveCount(1,{timeout:15000});
      page.once("dialog",d=>d.accept());
      await row.getByRole("button",{name:"Delete Synthetic CP06"}).click();
      await expect(row).toHaveCount(0);
    }
    await expect(page.getByText("Your shelf is empty")).toBeVisible({timeout:15000});
  }
});
