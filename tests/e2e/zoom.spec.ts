import {chromium,expect,test} from "@playwright/test";
import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";

test("Q22 real 200% zoom, focus transfer and keyboard access",async({},info)=>{
  test.setTimeout(120000);
  const dir=info.outputPath("isolated-profile");
  mkdirSync(join(dir,"Default"),{recursive:true});
  writeFileSync(join(dir,"Default","Preferences"),JSON.stringify({
    partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}
  }));
  const context=await chromium.launchPersistentContext(dir,{
    channel:process.env.CI?"chromium":"chrome",viewport:null,
    args:["--window-size=1280,900","--force-device-scale-factor=1"]
  });
  try{
    const page=context.pages()[0];
    await page.goto((process.env.ZOOM_URL||"http://127.0.0.1:4199")+"/app/sample/");
    expect(await page.evaluate(()=>devicePixelRatio)).toBeCloseTo(2);
    expect(await page.evaluate(()=>innerWidth)).toBeLessThanOrEqual(640);
    const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await fits();
    const start=page.getByText("Check privacy");
    await expect(start).toBeEnabled({timeout:15000});
    await start.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Masked preview")).toBeFocused();
    await page.getByText("Review request").focus();
    await page.keyboard.press("Enter");
    const summary=page.locator(".readiness summary");
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Exclude Project goal")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(summary).toContainText("1 excluded");
    await fits();
    await summary.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button",{name:"Undo",exact:true})).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(summary).toContainText("0 excluded");
    await fits();
  }finally{await context.close()}
});
