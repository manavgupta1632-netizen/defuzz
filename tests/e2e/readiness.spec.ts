import {test,expect} from "@playwright/test";
import {demo} from "./support/demo";

test("Q21 explain, exclude, undo and persist",async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto("/app/new/");
  await page.getByLabel("Client request").fill("Website. 2 pages: Home, About. Contact form.");
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  const summary=page.locator(".readiness summary");
  await expect(summary).toContainText("30%Brief readiness · 2/10");
  await summary.click();
  await page.getByLabel("Exclude Budget").check();
  await expect(summary).toContainText("33%Brief readiness · 2/9");
  await page.getByRole("button",{name:"Save brief"}).click();
  await page.getByLabel("Brief title").fill("Scope sample");
  await page.locator("dialog .button").click();
  await expect(page.getByText(/Saved v1/)).toBeVisible();
  await page.reload();
  await expect(summary).toContainText("33%Brief readiness · 2/9");
  await summary.click();
  for(const checkbox of await page.locator(".criterion input").all())await checkbox.check();
  await expect(summary).toContainText("N/ABrief readiness · 0/0");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("button",{name:"Undo",exact:true}).click();
  await expect(summary).toContainText("0%Brief readiness · 0/1");
});

if(process.env.LIVE_DEMO_URL)test("Q07 Q21 hosted demo",async({page,browser})=>{
  test.setTimeout(180000);
  const mobile=await browser.newPage({viewport:{width:375,height:812}});
  try{await demo(page,mobile,process.env.LIVE_DEMO_URL!)}finally{await mobile.close()}
});
