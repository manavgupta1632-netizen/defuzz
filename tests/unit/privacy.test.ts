import { expect, test } from "vitest";
import { mask, problem } from "../../src/lib/privacy/mask";

test.each([
  ["user+test@example.invalid", "EMAIL"],
  ["+91 98765 43210", "PHONE"],
  ["98765-43210", "PHONE"],
  ["+1 (202) 555-0148", "PHONE"],
  ["https://example.invalid/path?q=user@example.invalid", "URL"],
  ["www.example.invalid/path", "URL"],
  ["ABCDE1234F", "PAN"],
  ["2345 6789 0123", "AADHAAR"],
  ["1234567890123456", "ACCOUNT"],
  ["12345 67890 12345", "ACCOUNT"],
  ["merchant.42@okaxis", "UPI"],
  ["9876543210@ybl", "UPI"],
])("covers %s as one span", (value, kind) => {
  expect(mask("ID: "+value+".").text).toBe("ID: ["+kind+"_1].");
});

test("maps UTF-16 spans in both strings and preserves repeated labels",()=>{
  const input="📚 श्री a@b.test, b@b.test and a@b.test";
  const {text,spans}=mask(input);
  expect(text).toBe("📚 श्री [EMAIL_1], [EMAIL_2] and [EMAIL_1]");
  for(const s of spans){
    expect(input.slice(s.start,s.end)).toBe(s.value);
    expect(text.slice(s.maskedStart,s.maskedEnd)).toBe(s.token);
  }
  expect(mask(text).text).toBe(text);
});

test("reserves existing labels and keeps numbering after edits",()=>{
  const initial=mask("[EMAIL_1] test@x.invalid");
  expect(initial.text).toBe("[EMAIL_1] [EMAIL_2]");
  expect(mask("test@x.invalid or new@x.invalid",initial.spans).text)
    .toBe("[EMAIL_2] or [EMAIL_3]");
});

test("manual selection covers repeated Unicode names and rechecks later edits",()=>{
  const input="琉璃 Studio, 琉璃 Studio";
  const first=mask(input, [], "琉璃 Studio");
  expect(first.text).toBe("[PRIVATE_1], [PRIVATE_1]");
  expect(mask("琉璃 Studio",first.spans).text).toBe("[PRIVATE_1]");
});

test("ordinary counts, dates and costs stay readable",()=>{
  const input="5 pages by 2027-01-15, ₹50,000. 800 x 600, version 2.4.1";
  expect(mask(input).text).toBe(input);
});

test("input limits are explicit and non-destructive",()=>{
  for(const value of ["","   ","a".repeat(8001)]) expect(problem(value)).toBeTruthy();
  for(const value of ["x","a".repeat(8000)]) expect(problem(value)).toBe("");
});
