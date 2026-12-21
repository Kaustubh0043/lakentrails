import { randomUUID } from "node:crypto";
import { audit, collection, day, ensure, field, transaction, type Context, type Data } from "./base";
import { originals, selectedTariff, type Offer, type Item } from "./offers";
import type { mongo } from "mongoose";
import type { Booking } from "../booking";

function validate(id:string,d:Data,version:number):Offer {
  const kind=d.kind;
  ensure(kind==="package"||kind==="event","Choose package or event.");
  const start=field(d.start,16,false),end=field(d.end,16,false);
  if(start||end||kind==="event"){
    for(const date of [start,end]){
      day(date.slice(0,10));
      ensure(kind==="event"?/^.{10}T([01]\d|2[0-3]):[0-5]\d$/.test(date):date.length===10,"Check the schedule.");
    }
    ensure(kind==="event"?end>start:end>=start,"End must follow start.");
  }
  function rate(value:unknown){
    if(kind==="event")return [];
    ensure(Array.isArray(value)&&value.length===2&&value.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000),"Check guest rates.");
    return value as number[];
  }
  const original=originals.find(o=>o.id===id);
  if(original){
    ensure(original.kind===kind&&original.stay===(d.stay===true),"Existing categories are fixed.");
    if(kind==="event")ensure(start===original.start&&end===original.end,"Scheduled celebration triggers are locked.");
  }
  return {id,version,kind,title:field(d.title),description:field(d.description,1200,false),inclusions:field(d.inclusions,3000),
    start,end,available:d.available===true,pricing:kind==="event"?field(d.pricing,500):"",stay:d.stay===true,weekday:rate(d.weekday),weekend:rate(d.weekend)};
}
export async function catalog({db,user,data}:Context){
  const items=collection(db,"catalog");
  const action=field(data.action);
  if(action==="catalog"){
    const rows=await items.find({},{projection:{_id:0}}).toArray();
    return {items:[...rows,...originals.filter(o=>!rows.some(row=>row.id===o.id)).map(live=>({live,id:live.id,revision:0,history:[]}))]};
  }
  const id=data.id?field(data.id):randomUUID();
  ensure(user.role==="Owner"||action==="draft","Publishing requires the owner.",403);
  return transaction(async session=>{
    const existing=await items.findOne({_id:id},{session});
    ensure(!data.id||existing||originals.some(o=>o.id===id),"Unknown catalog item.");
    const item:Item=existing as unknown as Item??{id,live:originals.find(o=>o.id===id),revision:0,history:[]};
    ensure(item.revision===data.revision,"Refresh to see the latest revision.",409);
    const revision=item.revision+1;
    let live=item.live??null,draft=item.draft??null;
    if(action==="draft")draft=validate(id,data,revision);
    else {
      if(action==="publish"){
        ensure(draft,"Save and preview a draft first.");live={...draft,version:revision};
      } else if(action==="archive")live=null;
      else {
        const prior=item.history.find(h=>h.version===data.version);
        ensure(prior,"Unknown revision.");
        live=prior.offer?{...prior.offer,version:revision}:null;
      }
      draft=null;
    }
    const history=[...item.history,{at:new Date(),actor:user.email,version:item.revision,action,offer:item.live??null}];
    await items.replaceOne({_id:id},{id,live,draft,history,revision},{upsert:true,session});
    await audit(db,user,"catalog "+action,id,session);
    return {ok:true};
  });
}
export async function publicOffers(db:mongo.Db) {
  const rows=await collection(db,"catalog").find({revision:{$gt:0}},{projection:{id:1,live:1,_id:0}}).toArray();
  return rows.flatMap(row=>{
    if(row.live)return [row.live as Offer];
    const original=originals.find(o=>o.id===row.id);
    return original?[{...original,available:false,version:-1}]:[];
  });
}
export async function priceSelection(db:mongo.Db,b:Booking,input?:{id?:unknown;version?:unknown}) {
  const id=field(input?.id??b.experience);
  const item=await collection(db,"catalog").findOne({_id:id},{projection:{live:1}});
  if((!item||item.live?.version===0)&&id===b.experience&&!input?.version)return;
  const offer=item?.live as Offer|undefined;
  ensure(offer&&offer.available&&offer.kind==="package"&&offer.version===input?.version&&
    offer.stay===(b.experience==="stay-package")&&(!offer.start||(offer.start<=b.checkIn&&offer.end>=b.checkOut)),
    "This package or rate has changed or is unavailable for these dates. Reload and review the package.",409);
  return selectedTariff(offer);
}
