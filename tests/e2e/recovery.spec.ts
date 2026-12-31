import {expect,test} from "@playwright/test";

test("Q22 signed-out sample under sustained network throttling",async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:844});
  const session=await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.setCacheDisabled",{cacheDisabled:true});
  await session.send("Network.emulateNetworkConditions",{
    offline:false,latency:350,downloadThroughput:128000,uploadThroughput:64000
  });
  await page.goto((process.env.ANSWER_URL||"")+"/app/sample/",{timeout:60000});
  await expect(page.getByLabel("Client request")).toHaveValue(/bakery/,{timeout:15000});
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  await expect(page.getByLabel("Checklist",{exact:true})).toHaveValue(/contact form/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("Q22 narrow layout with keyboard and reduced motion",async({page})=>{
  await page.setViewportSize({width:320,height:680});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/app/sample/");
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  const save=page.getByRole("button",{name:"Save brief"});
  await save.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Brief title")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(save).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

if(process.env.TEST_HOSTED==="1")test("Q08 Q23 recover an interrupted client read and submission",async({page})=>{
  await page.setViewportSize({width:320,height:680});
  let attempts=0;
  const root=process.env.ANSWER_URL||"http://127.0.0.1:4199";
  await page.route("**/rpc/read_questions*",route=>{
    if(++attempts===1)return route.abort("internetdisconnected");
    return route.fulfill({json:{title:"Sample",questions:[{id:"a",body:"What is due?"}]}});
  });
  await page.route("**/rpc/submit_answers*",route=>route.abort("internetdisconnected"));
  await page.goto(root+"/c/#"+"a".repeat(64));
  await page.getByRole("button",{name:"Try again"}).click({timeout:20000});
  const field=page.getByLabel(/What is due/);
  await field.fill("A brochure");
  await page.getByText("Preview masked answers").click();
  await field.fill("Email owner@example.invalid");
  await expect(page.getByText("Send answers once")).toHaveCount(0);
  await page.getByText("Preview masked answers").click();
  await expect(field).toHaveValue("Email [EMAIL_1]");
  await page.getByText("Send answers once").click();
  await expect(page.getByText(/Delivery could not be confirmed/)).toBeVisible({timeout:25000});
  await expect(field).toHaveValue("Email [EMAIL_1]");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
