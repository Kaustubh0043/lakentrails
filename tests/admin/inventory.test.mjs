import test from "node:test";
import assert from "node:assert/strict";
import { conflict, manualRules, warnings } from "../../src/lib/management/inventory.ts";
import { permits } from "../../src/lib/management/permissions.ts";
const r={day:8,overnight:6,combined:8,shared:true,tents:3,rooms:1,other:0,adults:2,children:2,group:6,maxGroup:8,approveGroups:true,countChildren:true,countInfants:false,arrival:"15:00",departure:"11:00",dayStart:"09:00",dayEnd:"18:00",blocks:[]};
const a={start:"2031-02-02",end:"2031-02-03",stay:true,adults:2,children:1,infants:0,units:["T1"]};
test("unknown availability needs review, zero is a hard limit",()=>{
  const stay={...a,units:[]};
  assert.equal(conflict(manualRules,[stay]),"");
  assert(warnings(manualRules,stay,[]).length);
  assert(conflict({...manualRules,overnight:0},[stay]));
  assert(conflict({...manualRules,combined:2},[stay]));
  assert(conflict({...manualRules,maxGroup:2},[stay]));
  assert(conflict({...manualRules,adults:1},[a]));
  assert(conflict({...manualRules,tents:1},[stay]));
  assert(conflict({...manualRules,tents:0},[a]));
  assert.equal(conflict({...manualRules,tents:0},[{...a,units:["R1"]}]),"");
  const maintenance={...manualRules,blocks:[{start:a.start,end:a.start,units:["T1"],override:null}]};
  assert(conflict(maintenance,[stay]));
  assert(conflict(maintenance,[a]));
  assert(conflict({...manualRules,blocks:[{start:a.start,end:a.start,units:[],blackout:true,override:null}]},[stay]));
  assert.equal(warnings(r,a,[]).length,0);
  assert(warnings(r,a,[{...a,units:["R1"]}]).some(w=>w.includes("overlap")));
});
test("roles fail closed",()=>{
  assert(!permits("Staff","payments")&&!permits("Administrator","inventory")&&permits("Owner","export")&&!permits("Owner","constructor"));
});
test("unit collision, checkout turn, maintenance and event overrides",()=>{
  assert(conflict(r,[a,a]));
  assert.equal(conflict(r,[a,{...a,start:a.end,end:"2031-02-04"}]),"");
  for(const b of [{units:["T1"]},{blackout:true},{override:2}])
    assert(conflict({...r,blocks:[{start:a.start,end:a.end,units:[],override:null,...b}]},[a]));
});
test("shared capacity, group approval and exclusivity",()=>{
  const d={...a,stay:false,units:[],end:a.start,adults:6,children:0,approved:true};
  assert(conflict(r,[a,d]));
  assert.equal(conflict({...r,shared:false},[a,d]),"");
  assert(conflict(r,[{...d,approved:false}]));
  assert(conflict({...r,shared:false,allowExclusive:true},[a,{...d,exclusive:true}]));
});
