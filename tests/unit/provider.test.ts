import {test,expect,vi} from "vitest";
import {suggest,localMeter} from "../../src/lib/brief/provider";

const input="📚 We’ll   send photos. No login needed.";
const valid=(quote:string)=>JSON.stringify({items:[{
  category:"feature",decision:"Features",text:"login",quote,status:"confirmed",reason:null
}],questions:[]});

test("Q09 malformed response retried once, normalized evidence restored, no auto-confirmation",async()=>{
  const send=vi.fn().mockResolvedValueOnce("bad json").mockResolvedValue(valid("We'll send photos"));
  const result=await suggest(input,"u",send,localMeter(10));
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[0][0].data).toBe(input);
  expect(result.suggestions[0]).toMatchObject({quote:"We’ll   send photos",start:3,status:"unclear"});
});

test("Q09 invented and ambiguous quotes suppressed",async()=>{
  for(const quote of ["not in the text","login"]){
    const r=await suggest("login or login","u",async()=>valid(quote),localMeter(10));
    expect(r.suggestions).toEqual([]);
    expect(r.error).toBeTruthy();
  }
});

test("bad schema, outage and timeout preserve submitted text, return error, never substitute samples",async()=>{
  for(const send of [vi.fn(async()=>"{}"),vi.fn(async()=>{throw Error();}),vi.fn(()=>new Promise<string>(()=>{}))]){
    const r=await suggest(input,"u",send,localMeter(10),15);
    expect(r.input).toBe(input);
    expect(r.error).toBeTruthy();
    expect(r.suggestions).toEqual([]);
    expect(send.mock.calls.length).toBeLessThanOrEqual(2);
  }
});

test("user and global call caps apply before transport including retries",async()=>{
  const meter=localMeter(11,()=>10);
  for(let i=0;i<10;i++) expect(meter("first")).toBe(true);
  expect(meter("first")).toBe(false);
  const send=vi.fn(async()=>"{}");
  expect((await suggest(input,"second",send,meter)).error).toMatch(/limit/);
  expect(send).toHaveBeenCalledTimes(1);
  await suggest("user@example.invalid","u",send,localMeter(12));
  expect(send).toHaveBeenCalledTimes(1);
});
