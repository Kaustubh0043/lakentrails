import { privateSetting } from "../bookingEnvironment";
import { createHash } from "node:crypto";
import { addresses,dispatch,recipientId } from "../notifyOwners";
import { audit,collection,ensure,field,transaction,type Context } from "./base";

const readPath=(email:string)=>"readBy."+createHash("sha256").update(email).digest("hex");
export function unread(ctx:Context){
  return ctx.db.collection("enquiries").countDocuments({"enquiry.reference":{$exists:true},[readPath(ctx.user.email)]:{$exists:false}});
}
export async function inbox(ctx:Context){
  const {db,user,data}=ctx,rows=collection(db,"enquiries");
  const seen=readPath(user.email);
  if(data.action==="inbox"){
    const page=Number(data.inboxPage??1);
    ensure(Number.isSafeInteger(page)&&page>=1&&page<=100000,"Invalid page.");
    const items=await rows.aggregate([
      {$match:{"enquiry.reference":{$exists:true},...(data.unread?{[seen]:{$exists:false}}:{})}},
      {$sort:{"enquiry.acceptedAt":-1}},{$skip:(page-1)*20},{$limit:21},
      {$project:{_id:0,reference:"$enquiry.reference",at:"$enquiry.acceptedAt",name:"$enquiry.booking.name",seen:"$"+seen,
        ...(user.role==="Owner"?{ownerNotifications:1}:{})}}
    ]).toArray();
    return {items:items.slice(0,20).map(({ownerNotifications,...r})=>({...r,delivery:user.role==="Owner"?addresses().map(recipient=>{
      const row=ownerNotifications?.[recipientId(recipient)];
      return {recipient,state:row?.state??"No attempt",at:row?.at,canCheck:!!row?.providerId};
    }):[]})),more:items.length>20,unread:await unread(ctx)};
  }
  const reference=field(data.reference);
  const filter={"enquiry.reference":reference};
  if(data.action==="read"){
    await rows.updateOne(filter,{$set:{[seen]:new Date()}});
    return {ok:true};
  }
  ensure(user.role==="Owner","Unauthorized.",403);
  const recipient=field(data.recipient);
  ensure(addresses().includes(recipient),"Recipient no longer authorized.");
  const id=recipientId(recipient),path="ownerNotifications."+id;
  if(data.action==="delivery"){
    const row=await rows.findOne(filter,{projection:{ownerNotifications:1}});
    const providerId=row?.ownerNotifications?.[id]?.providerId;
    ensure(typeof providerId==="string"&&/^[a-f0-9-]{36}$/i.test(providerId),"No provider ID.");
    const response=await fetch("https://api.resend.com/emails/"+providerId,{headers:{Authorization:"Bearer "+privateSetting("RESEND_API_KEY")?.trim()},cache:"no-store",signal:AbortSignal.timeout(6000)});
    ensure(response.ok,"Delivery lookup unavailable. Check Resend read permissions.");
    const state=(await response.json()).last_event;
    ensure(["sent","delivered","bounced","complained","delivery_delayed","opened","clicked","failed","suppressed","queued"].includes(state),"Unknown provider state.");
    await rows.updateOne(filter,{$set:{[path+".state"]:state}});
    return {message:"Provider status · "+state};
  }
  const notice=await transaction(async session=>{
    const preferences=await collection(db,"resortSettings").findOne({_id:"business"},{session});
    ensure(!preferences?.muted?.includes(recipient),"Recipient disabled.");
    const row=await rows.findOneAndUpdate({...filter,[path+".at"]:{$gt:new Date(Date.now()-23*3600000)},
      [path+".state"]:"unconfirmed",[path+".lastRetry"]:{$not:{$gt:new Date(Date.now()-60000)}}},
      {$set:{[path+".state"]:"pending",[path+".lastRetry"]:new Date()}},{session});
    ensure(row,"Retry unavailable. Wait one minute or reconcile in Resend after 23 hours.",409);
    await audit(db,user,"retry owner email",reference,session);
    return row.enquiry;
  });
  return {message:await dispatch(db,recipient,notice)?"Accepted by Resend.":"Dispatch remains unconfirmed."};
}
