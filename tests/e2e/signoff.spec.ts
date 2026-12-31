import {test,expect,type Page} from "@playwright/test";
import {PGlite} from "@electric-sql/pglite";
import {readFileSync,readdirSync} from "node:fs";
import {localMeter,suggest} from "../../src/lib/brief/provider";
import {demo} from "./support/demo";

if(process.env.TEST_SIGNOFF==="1")for(const mixed of [false,true])test(mixed?"Q07 Q21 offline demo with a fake provider":"Q19 owner and phone sign the identical saved scope, then fork",async({page,browser})=>{
  test.setTimeout(135000);
  const db=new PGlite();
  const owner=crypto.randomUUID(),id=crypto.randomUUID();
  const snapshot={title:"Orchard studio",text:"Owner only",items:[],draft:{changes:{},edits:{
    brief:{base:"Original",value:"Five pages"} }},language:"en",expanded:false,pending:["Budget"],
    outputs:{brief:"Original",checklist:"Deliver site",en:"Private draft",hi:"",enMore:"",hiMore:""}};
  const mobile=await browser.newPage({viewport:{width:375,height:812}});
  let dropped=false;
  try{
    await db.exec(`create role authenticated;create role anon;create schema auth;
      create table auth.users(id uuid primary key); insert into auth.users values ('${owner}');
      create function auth.uid() returns uuid language sql stable as $$select '${owner}'::uuid$$;`);
    for(const file of readdirSync("supabase/migrations").filter(f=>f.endsWith(".sql")).sort()){
      await db.exec(readFileSync("supabase/migrations/"+file,"utf8"));
    }
    const scalar=async(sql:string,args:unknown[])=>(await db.query<{v:unknown}>("select "+sql+" as v",args)).rows[0].v;
    if(!mixed)await scalar("save_brief($1,0,$2,$3)",[id,owner,snapshot]);
    // Route requests into real SQL without sending any test project to a hosted account.
    async function intercept(p:Page){
      await p.route("**/rest/v1/**",async route=>{
        const req=route.request(),url=new URL(req.url()),op=url.pathname.split("/").at(-1);
        const revision=Number(url.searchParams.get("revision")?.slice(3));
        const body=req.postDataJSON()??{};
        try{
          let json:unknown;
          if(op==="read_signoff")json=await scalar("read_signoff($1)",[body.p_token]);
          else if(op==="decide_signoff")json=await scalar("decide_signoff($1,$2,$3)",[body.p_token,body.p_outcome,body.p_value]);
          else if(op==="read_questions")json=await scalar("read_questions($1)",[body.p_token]);
          else if(op==="submit_answers")json=await scalar("submit_answers($1,$2)",[body.p_token,body.p_answers]);
          else if(p!==page)return route.abort();
          else if(op==="signoff_link")json=await scalar("signoff_link($1,$2,$3,$4)",[body.p_id,body.p_rev,body.p_action,body.p_hash??null]);
          else if(op==="projects")json=(await db.query("select * from projects")).rows;
          else if(op==="brief_versions")json=(await db.query("select * from brief_versions order by revision desc")).rows;
          else if(op==="question_link")json=await scalar("question_link($1,$2,$3,$4,$5)",[body.p_id,body.p_rev,body.p_action,body.p_hash??null,body.p_ids??null]);
          else if(op==="questions")json=(await db.query("select * from questions where revision=$1 order by priority",[revision])).rows;
          else if(op==="client_answers")json=(await db.query("select a.*,json_build_object('masked_text',m.masked_text) messages from client_answers a left join messages m on m.id=a.message_id where a.revision=$1 and a.review_state='pending'",[revision])).rows;
          else if(op==="review_answers")json=await scalar("review_answers($1,$2,$3,$4,$5)",[body.p_id,body.p_rev,body.p_link,body.p_choices,body.p_snapshot]);
          else if(op==="save_brief"){
            json=await scalar("save_brief($1,$2,$3,$4)",[body.p_id,body.p_revision,body.p_owner,body.p_snapshot]);
            // Q10: commit the insert, then lose only its acknowledgement.
            if(mixed&&!dropped){dropped=true;return route.abort("internetdisconnected")}
          }
          else json=[];
          await route.fulfill({json});
        }catch(e){
          const code=(e as {code?:string}).code;
          await route.fulfill({status:400,json:{message:"Unavailable",code}});
        }
      });
    }
    await intercept(page);await intercept(mobile);
    const session={access_token:"fixture",refresh_token:"fixture",expires_at:Math.floor(Date.now()/1000)+3600,user:{id:owner}};
    await page.addInitScript(data=>localStorage.setItem("sb-cp07-auth-token",JSON.stringify(data)),session);
    await page.route("**/auth/v1/**",route=>route.fulfill({json:session.user}));
    if(mixed)return await demo(page,mobile,"",async text=>{
      const result=await suggest(text,"offline",async({data})=>{
        expect(data).toContain("[PHONE_1]");
        return JSON.stringify({items:[{category:"deliverable",decision:"Pages",quote:"5 pages",text:"Five pages",status:"confirmed",reason:null}],questions:[]});
      },localMeter(1));
      expect(result.suggestions).toMatchObject([{quote:"5 pages",status:"unclear"}]);
    });
    await page.goto("/app/saved/?kind=cloud&id="+id);
    await verifySignoff(page,mobile);
  }finally{await mobile.close();await db.close()}
});

if(process.env.LIVE_SIGNOFF_URL)test("Q19 live sign-off in two independent profiles",async({page,browser})=>{
  test.setTimeout(240000);
  const root=process.env.LIVE_SIGNOFF_URL;
  page.on("response",res=>{
    if(!res.ok()&&res.url().includes(".supabase.co/"))console.log(new URL(res.url()).pathname,res.status());
  });
  const mobile=await browser.newPage({viewport:{width:375,height:812}});
  const title="Q19 synthetic "+crypto.randomUUID().replace(/\d/g,n=>String.fromCharCode(103+Number(n)));
  await page.goto(root+"/app/new/");
  await page.getByLabel("Client request").fill("Five pages for a bakery website. Owner only.");
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  await page.getByLabel("Project brief",{exact:true}).fill("Five pages");
  await page.getByLabel("Questions",{exact:true}).fill("Private draft");
  await page.getByRole("button",{name:"Save brief"}).click();
  await page.getByLabel("Brief title").fill(title);
  await page.getByRole("combobox",{name:"Storage"}).selectOption("cloud");
  await page.getByText("Save to cloud").click();
  await expect(page.getByText(/Saved v1/)).toBeVisible({timeout:30000});
  try{
    await verifySignoff(page,mobile);
  }finally{
    await mobile.close();
    await page.goto(root+"/app/");
    const remove=page.getByRole("button",{name:"Delete "+title,exact:true});
    await expect(remove).toBeVisible({timeout:20000});
    page.once("dialog",d=>d.accept());
    await remove.click();
    await expect(page.getByText("Your shelf is empty")).toBeVisible({timeout:20000});
  }
});

async function verifySignoff(page:Page,mobile:Page){
    page.setDefaultTimeout(20000);
    mobile.setDefaultTimeout(20000);
    await page.getByText("Preview for approval · v1").click();
    const issue=async()=>{
      await page.getByText("Create approval link").click();
      const link=await page.getByLabel("Private approval link").inputValue();
      await mobile.goto(link);
      await expect(mobile.getByText("Five pages",{exact:true})).toBeVisible({timeout:15000});
      expect(mobile.url().includes("#")).toBe(false);
      await expect(mobile.locator("body")).not.toContainText("Owner only");
      await expect(mobile.locator("body")).not.toContainText("Private draft");
      await expect(mobile.locator(".openItems")).toContainText("Budget");
      expect(await mobile.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
      return link;
    };
    const revoked=await issue();
    await page.getByText("Revoke approval link").click();
    await expect(page.getByText("Approval link revoked.")).toBeVisible();
    await mobile.goto(revoked);
    await expect(mobile.getByText("Link unavailable")).toBeVisible();
    await mobile.goto("about:blank");
    await issue();
    await mobile.getByLabel("Request changes").check();
    await mobile.locator("textarea").fill("Contact studio@example.invalid");
    await mobile.getByText("Preview masked note").click();
    await expect(mobile.locator("textarea")).toHaveValue("Contact [EMAIL_1]");
    await mobile.getByRole("checkbox").check();
    await mobile.getByText("Send change request").click();
    await expect(mobile.getByText("Changes requested")).toBeVisible();
    await expect(page.getByText("Contact [EMAIL_1]")).toBeVisible({timeout:22000});
    await mobile.goto("about:blank");
    const second=await issue();
    await mobile.getByLabel("Approve version 1").check();
    await mobile.getByLabel("Type your name").fill("Sample Client");
    await expect(mobile.getByText("Confirm approval")).toBeDisabled();
    await mobile.getByRole("checkbox").check();
    await mobile.getByText("Confirm approval").click();
    await expect(mobile.getByText("Version 1 approved")).toBeVisible();
    await mobile.goto(second);
    await expect(mobile.getByText("Link unavailable")).toBeVisible();
    await expect(page.getByText(/Approved by Sample Client/)).toBeVisible({timeout:22000});
    await expect(page.getByLabel("Project brief",{exact:true})).toHaveCount(0);
    await verifyScope(page,mobile);
    await page.getByText("Start a new draft").click();
    await page.getByLabel("Project brief",{exact:true}).fill("Seven pages");
    await page.getByText("Save v3",{exact:true}).click();
    await page.getByText("Save to cloud").click();
    await expect(page.getByText(/Saved v3/)).toBeVisible({timeout:15000});
    await page.locator(".versions summary").click();
    await page.getByText(/Version 1 · approved/).click();
    await expect(page.locator(".sealSheet")).toContainText("Five pages");
    await expect(page.locator(".sealSheet")).not.toContainText("Seven pages");
    await expect(page.getByText("Start a new draft")).toHaveCount(0);
}

async function verifyScope(page:Page,mobile:Page){
  page.setDefaultTimeout(20000);
  const requests:string[]=[];
  page.on("request",r=>{if(r.url().includes("/rest/v1/"))requests.push(r.postData()??"")});
  await page.getByText("Compare a follow-up").click();
  await page.getByLabel("Client request").fill("Eight instead of five, add booking, add login, maybe a blog, private@example.invalid");
  await page.getByText("Check privacy").click();
  await page.getByText("Review request").click();
  await page.getByText("Reject all").click();
  await expect(page.getByText(/No draft created/)).toBeVisible();
  await expect(page.getByText(/Create draft/)).toHaveCount(0);
  const accept=page.getByRole("button",{name:"Accept",exact:true});
  await accept.first().click();
  await accept.nth(1).click();
  await page.getByRole("button",{name:"Reject",exact:true}).last().click();
  const saved=page.waitForRequest(r=>r.url().endsWith("/rpc/save_brief"));
  await page.getByText("Create draft · 2 accepted").click();
  const req=await saved;
  await expect(page.getByText("Preview for approval · v2")).toBeVisible({timeout:20000});
  expect(requests.join("")).not.toContain("private@example.invalid");
  expect(req.postData()).toContain("[EMAIL_1]");
  // Replay the exact write, including its original expected revision.
  if(process.env.LIVE_SIGNOFF_URL){
    const {apikey,authorization}=await req.allHeaders();
    const retry=await page.request.post(req.url(),{headers:{apikey,authorization},data:req.postDataJSON(),maxRedirects:0});
    expect((await retry.json()).code).toBe("40001");
  }
  await page.getByText("Scope decisions · from v1").click();
  await expect(page.getByText(/Changed · Accepted/)).toBeVisible();
  await expect(page.getByText(/Added · Rejected/)).toBeVisible();
  await page.getByText("Preview for approval · v2").click();
  await page.getByText("Create approval link").click();
  await mobile.goto(await page.getByLabel("Private approval link").inputValue());
  await expect(mobile.locator(".sealSheet")).toContainText("8 pages",{timeout:15000});
  await expect(mobile.locator(".sealSheet")).toContainText("booking");
  await expect(mobile.locator("body")).not.toContainText("maybe a blog");
  await expect(mobile.locator("body")).not.toContainText("login");
  await mobile.getByLabel("Approve version 2").check();
  await mobile.getByLabel("Type your name").fill("Sample Client");
  await mobile.getByRole("checkbox").check();
  await mobile.getByText("Confirm approval").click();
  await expect(mobile.getByText("Version 2 approved")).toBeVisible();
  await expect(page.getByText("Approved version 2 is locked.")).toBeVisible({timeout:22000});
  await expect(page.locator(".versions a")).toHaveCount(2);
}
