import { collection, ensure, range, type Context } from "./base";
import type { Allocation, Rules } from "./inventory";
import type { Entry } from "../adminTypes";

export type Payment={amount:number;method:string;date:string;reference:string;actor:string;at:string;key:string};
export type Reservation=Entry & {allocation?:Allocation; value?:number; received:number; payments:Payment[]; everConfirmed:boolean; legalHold:boolean;};
export async function records({db,data}:Context,mode:string) {
  const {start,end,dates}=range(data);
  const match=["calendar","bookings"].includes(mode)?{"enquiry.booking.checkIn":{$lte:end},"enquiry.booking.checkOut":{$gte:start}}:
    mode==="payments"?{"admin.everConfirmed":true,$or:[{"admin.confirmedAt":dates},{"admin.payments.date":{$gte:start,$lte:end}},{"admin.status":"Confirmed"}]}:
    {"enquiry.acceptedAt":dates};
  const rows=await db.collection("enquiries").aggregate<Reservation>([
    {$match:{...match,"enquiry.reference":{$type:"string"}}},{$sort:{"enquiry.acceptedAt":-1}},{$limit:2001},
    {$project:{_id:0,reference:"$enquiry.reference",acceptedAt:"$enquiry.acceptedAt",channel:"$enquiry.channel",
      booking:"$enquiry.booking",pricing:"$enquiry.pricing",revision:{$ifNull:["$admin.revision",0]},status:{$ifNull:["$admin.status","New"]},
      allocation:"$admin.allocation",...(mode==="calendar"?{}:{value:"$admin.value",everConfirmed:"$admin.everConfirmed",legalHold:"$admin.legalHold"}),
      ...(mode==="calendar"?{}:{received:{$ifNull:["$admin.received",0]},payments:{$ifNull:["$admin.payments",[]]},confirmedAt:"$admin.confirmedAt"})}},
  ]).toArray();
  ensure(rows.length<=2000,"Too many results. Narrow the period.");
  return rows;
}
export async function calendar(ctx:Context){
  const config=await collection(ctx.db,"resortSettings").findOne({_id:"inventory"});
  return {rows:await records(ctx,"calendar"),rules:config?.rules as Rules|undefined};
}
