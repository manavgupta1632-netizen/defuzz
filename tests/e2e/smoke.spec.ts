import {test,expect} from "@playwright/test";

for(const width of [390,1280]){
 test("guest journey "+width,async({page})=>{
   await page.setViewportSize({width,height:850});
   await page.goto("/");
   await page.keyboard.press("Tab");
   await expect(page.getByRole("link",{name:"defuzz"})).toBeFocused();
   await expect(page.locator(":focus-visible")).toHaveCount(1);
   await page.getByRole("button",{name:"See questions"}).click();
   await expect(page.getByText("Which five pages do you need?")).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
   await page.getByRole("button",{name:"Back to review"}).click();
   await expect(page.getByText("Confirmed",{exact:true})).toBeVisible();
   await page.getByText("Try a sample").click();
   await expect(page.getByLabel("Client request")).toHaveValue(/bakery/);
   await page.getByText("Check privacy").click();
   await page.getByText("Review request").click();
   await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue(/contact form/);
   await expect(page.getByLabel("Checklist",{exact:true})).not.toHaveValue(/ASAP/);
   await page.getByLabel("Project brief").fill("My draft");
   await expect(page.getByLabel("Project brief")).toHaveValue("My draft");
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
   await page.getByRole("link",{name:"My briefs"}).click();
   await page.getByText("Open a new brief").click();
   await expect(page.getByText("Check privacy")).toBeDisabled();
   await page.getByLabel("Client request").fill("Website with a blog. No login needed.");
   await page.getByText("Check privacy").click();
   await page.getByText("Review request").click();
   await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue(/blog/);
   await expect(page.getByLabel("Checklist",{exact:true})).not.toHaveValue(/login/);
 });
}
