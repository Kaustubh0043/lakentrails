import {test} from "node:test";
import assert from "node:assert/strict";
import {measure} from "../../src/lib/management/metrics.ts";

test("metrics skip opt-out, admin and unapproved pages and omit URL details",async t=>{
  let consent=false,gate=false;
  const events=[];
  const original=new Map();
  for(const [k,v] of Object.entries({
    fetch:async(_url,init)=>events.push(JSON.parse(init.body)),
    document:{querySelector:()=>gate,referrer:"https://instagram.com/secret"},
    localStorage:{getItem:()=>JSON.stringify({analytics:consent,firstParty:true,version:2})},
    location:{hostname:"lakentrails.in",protocol:"https:",pathname:"/events/private-id"},
    navigator:{webdriver:false,userAgent:"Safari"},innerWidth:390
  })){
    original.set(k,Object.getOwnPropertyDescriptor(globalThis,k));
    Object.defineProperty(globalThis,k,{value:v,configurable:true});
  }
  t.after(()=>{for(const [k,v] of original)if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]});
  measure("view");
  gate=true;
  measure("verified");
  consent=true;
  measure("booking");
  location.hostname="localhost";
  measure("visit");
  location.hostname="lakentrails.in";
  navigator.webdriver=true;
  measure("visit");
  navigator.webdriver=false;
  consent=false;
  measure("trailmate");
  consent=true;
  location.pathname="/admin";
  measure("trailmate");
  assert.deepEqual(events,[{signal:"booking",page:"/events",source:"Internal",device:"Mobile",consent:true}]);
});
