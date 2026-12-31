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
