import { createHash, randomUUID } from "node:crypto";
import type { mongo } from "mongoose";
import { bookingError, emailAddress, phoneNumber, quote, resortToday, type Booking } from "../booking";
import { audit, collection, day, ensure, field, transaction, type Context, type Data } from "./base";
import { conflict, limits, manualRules, warnings, validUnit, type Allocation } from "./inventory";
import { statuses, type Status } from "../adminTypes";
import { priceSelection } from "./catalog";

function number(value: unknown, min=0, max=100000) {
  ensure(typeof value==="number"&&Number.isSafeInteger(value)&&value>=min&&value<=max,"Check the numeric limits.");
  return value;
}
function units(input:unknown) {
  ensure(Array.isArray(input)&&input.length<=1000,"Invalid unit list.");
  return input.map(u=>field(u,10).toUpperCase());
}
function rules(input:Data) {
  const r={...manualRules};
  for(const key of Object.keys(limits) as (keyof typeof limits)[])r[key]=input[key]==null?null:number(input[key]);
  ensure((r.group==null||r.group>0&&(r.maxGroup==null||r.maxGroup>=r.group))&&
    (r.tents??0)+(r.rooms??0)+(r.other??0)<=1000,"Check group or inventory limits.");
  for(const key of ["shared","countChildren","countInfants","approveGroups","allowExclusive"] as const){
    const v=input[key]??manualRules[key];ensure(typeof v==="boolean","Check policy selections.");r[key]=v;
  }
  ensure(!r.approveGroups||r.group!=null,"Set a threshold for owner group approval.");
  ensure(r.shared||r.combined==null,"Enable shared capacity to apply a combined limit.");
  for(const key of ["arrival","departure","dayStart","dayEnd"] as const){
    if(input[key]==null||input[key]==="")continue;
    const v=field(input[key],5);ensure(/^([01]\d|2[0-3]):[0-5]\d$/.test(v),"Invalid time.");r[key]=v;
  }
  ensure((!r.dayStart&&!r.dayEnd)||(r.dayStart&&r.dayStart<r.dayEnd),"Enter both day visit hours or leave both blank.");
  const blocks=input.blocks??[];
  ensure(Array.isArray(blocks)&&blocks.length<=100,"Invalid blocks.");
  r.blocks=blocks.map(b=>{
    const start=day(b.start),end=day(b.end),list=units(b.units);
    ensure(start<=end&&list.every(u=>validUnit(r,u)),"Check block dates and unit codes.");
    return {start,end,units:list,blackout:b.blackout===true,override:b.override===null?null:number(b.override)};
  });
  const overrides=r.blocks.filter(b=>b.override!==null).sort((a,b)=>a.start.localeCompare(b.start));
  ensure(overrides.every((b,i)=>!i||b.start>overrides[i-1].end),"Capacity overrides cannot overlap.");
  return r;
}
export async function inventory({db,user,data}:Context) {
  const settings=collection(db,"resortSettings");
  if(!data.save)return {inventory:await settings.findOne({_id:"inventory"})};
  ensure(data.approved===true,"Explicit owner approval required.");
  const next=rules(data);
  return transaction(async session=>{
    const old=await settings.findOne({_id:"inventory"},{session});
    ensure((old?.revision??0)===data.revision,"Inventory changed. Refresh first.",409);
    const existing=await allocations(db,session,resortToday());
    const reason=conflict(next,existing);
    ensure(!reason,"Existing bookings: "+reason,409);
    const revision=(old?.revision??0)+1;
    await settings.updateOne({_id:"inventory"},{$set:{rules:next,revision,approvedBy:user.email,at:new Date()}},{upsert:true,session});
    await db.collection("adminAudit").insertOne({actor:user.email,action:"inventory",revision,rules:next,at:new Date()},{session});
    return {ok:true};
  });
}
async function allocations(db:mongo.Db,session:mongo.ClientSession,start:string,end?:string){
  const rows=await db.collection("enquiries").find({"admin.status":"Confirmed","enquiry.booking.checkOut":{$gte:start},
    ...(end?{"enquiry.booking.checkIn":{$lte:end}}:{})},{projection:{"admin.allocation":1},session}).toArray();
  return rows.map(row=>{
    ensure(row.admin?.allocation,"A prior confirmation requires inventory reconciliation.",409);
    return row.admin.allocation as Allocation;
  });
}
export async function update({db,user,data}:Context) {
  const reference=field(data.reference),revision=number(data.revision),status=data.status as Status,note=field(data.note,1500,false);
  ensure(/^LNT-[a-f0-9-]{36}$/.test(reference)&&statuses.includes(status),"Invalid request.");
  return transaction(async session=>{
    const records=collection(db,"enquiries");
    const prior=await records.findOne({"enquiry.reference":reference},{session});
    ensure(prior&&(prior.admin?.revision??0)===revision,"This enquiry changed. Refresh before editing.",409);
    const from:Status=prior.admin?.status??"New";
    ensure(from!==status||note,"Change the status or add a note.");
    const set:mongo.Document={"admin.status":status};
    let acknowledged:string[]=[];
    if(from!==status&&[from,status].some(s=>s==="Cancelled"||s==="Confirmed"))
      ensure(user.role!=="Staff","Manager access required.",403);
    if(from!==status&&from==="Confirmed") {
      ensure(status==="Cancelled","Cancel a confirmed stay to release inventory.");
      ensure(!(prior.admin?.received>0),"Reconcile received funds before cancellation.");
    }
    if(from!==status&&status==="Confirmed"){
      // A shared write serializes transactions even when two different enquiry documents are updated.
      const config=await collection(db,"resortSettings").findOneAndUpdate({_id:"inventory"},{$inc:{lock:1}},{session,upsert:true});
      ensure(!config?.rules||config.approvedBy,"Owner review of existing rules is required.",409);
      const policy=config?.rules??manualRules;
      const b=prior.enquiry.booking,g=b.guests;
      const large=g.isLargeEvent;
      const a:Allocation={reference,start:day(b.checkIn),end:day(b.checkOut),stay:b.experience==="stay-package",
        adults:number(large?data.adults:g.adults,1),children:number(large?data.children:g.childrenAbove5+g.childrenBelow5),
        infants:number(large?data.infants:g.infants),units:b.experience==="stay-package"?units(data.units??[]):[],
        exclusive:data.exclusive===true,approved:user.role==="Owner"&&data.approved===true};
      ensure(!large||a.adults+a.children+a.infants>=50,"Enter actual group numbers.");
      ensure(a.start>=resortToday(),"Cannot confirm a past arrival.");
      const existing=await allocations(db,session,a.start,a.end);
      const reason=conflict(policy,[...existing,a]);
      ensure(!reason,reason,409);
      acknowledged=warnings(policy,a,existing);
      if(acknowledged.length){
        const token=createHash("sha256").update(JSON.stringify([user.email,revision,config?.revision??0,a,
          existing.map(o=>o.reference).sort(),acknowledged])).digest("hex");
        if(data.acknowledge!==true||data.warningToken!==token)
          return {ok:false,warnings:acknowledged,warningToken:token};
      }
      set["admin.allocation"]=a;
      set["admin.value"]=number(data.value,0,100000000);
      set["admin.everConfirmed"]=true;
      set["admin.confirmedAt"]=new Date();
    }
    const change={actor:user.email,from,to:status,note,at:new Date(),...(acknowledged.length?{acknowledged}:{})};
    set["admin.history"]=[...(prior.admin?.history??[]),change];
    await records.updateOne({_id:prior._id},{$inc:{"admin.revision":1},$set:set},{session});
    await audit(db,user,"enquiry "+from+" → "+status+(acknowledged.length?" · Availability acknowledged: "+acknowledged.join(" "):""),reference,session);
    return {ok:true};
  });
}
export async function manual({db,user,data}:Context) {
  const b=data.booking as Booking;
  ensure(b&&typeof b==="object"&&typeof b.phone==="string"&&typeof b.email==="string","Invalid booking.");
  const phone=phoneNumber(b.phone),email=emailAddress(b.email);
  ensure(phone&&(!b.email||email)&&["phone","whatsapp"].includes(String(data.channel))&&data.adult===true,"Check adult contact details.");
  const booking:Booking={name:field(b.name),email,phone,experience:b.experience,checkIn:day(b.checkIn),checkOut:day(b.checkOut),
    notes:field(b.notes,1500,false),guests:{adults:number(b.guests?.adults,1),childrenAbove5:number(b.guests?.childrenAbove5),
      childrenBelow5:number(b.guests?.childrenBelow5),infants:number(b.guests?.infants),pets:number(b.guests?.pets),isLargeEvent:b.guests?.isLargeEvent===true}};
  const error=bookingError({...booking,email:email||"validation@example.invalid"});
  ensure(!error,error);
  const offer=await priceSelection(db,booking,b.offer);
  if(offer)booking.offer=offer;
  const key=field(data.key);
  ensure(/^[a-f0-9-]{36}$/.test(key),"Invalid submission ID.");
  const enquiry={booking,pricing:quote(booking),reference:"LNT-"+randomUUID(),acceptedAt:new Date(),channel:field(data.channel),createdBy:user.email,acknowledgement:"manual"};
  return transaction(async session=>{
    const result=await collection(db,"enquiries").updateOne({_id:"manual:"+key},{$setOnInsert:{enquiry}},{upsert:true,session});
    if(result.upsertedCount)await audit(db,user,"manual enquiry",enquiry.reference,session);
    return {ok:true,fresh:!!result.upsertedCount,enquiry};
  });
}
