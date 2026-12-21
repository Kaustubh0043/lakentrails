import assert from "node:assert/strict";
import test from "node:test";
import { csv,xlsx } from "../../src/lib/management/spreadsheet.ts";
test("CSV protects formula prefixes and XLSX emits no executable cells",()=>{
  const data=[["=12"," \t+1","@first","-cmd","Guest, \"A\"","₹500",22]];
  const encoded=csv(data);
  for(const item of data[0].slice(0,4))assert.ok(encoded.includes("'"+item));
  const workbook=Buffer.from(xlsx(data)).toString();
  assert.ok(workbook.includes('t="inlineStr"')&&!workbook.includes("<f>"));
});
