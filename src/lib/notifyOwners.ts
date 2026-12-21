import { privateSetting } from "./bookingEnvironment";
import { createHash } from "node:crypto";
import { emailAddress, type quote } from "./booking";
import { ownerEmail } from "./bookingEmails";
import { bookingDatabase, sendEmail } from "./bookingStore";
import type { mongo } from "mongoose";

type Notice = { reference: string; pricing: ReturnType<typeof quote>; booking: { checkIn: string } };

export const addresses = () => [...new Set((privateSetting("BOOKING_OWNER_EMAILS") ?? "").split(",").map(emailAddress).filter(Boolean))];
export const recipientId=(email:string)=>createHash("sha256").update(email).digest("hex");
export async function dispatch(db:mongo.Db,recipient:string,{reference,pricing,booking}:Notice) {
  const id=recipientId(recipient),path="ownerNotifications."+id;
  let providerId="";
  const queued = await sendEmail(recipient, "Lake N Trails · New booking enquiry · " + reference,
    ownerEmail(reference, pricing, booking.checkIn), "owner/" + reference + "/" + id,value=>{providerId=value});
  await db.collection("enquiries").updateOne({"enquiry.reference":reference,[path+".state"]:"pending"},
    {$set:{[path+".state"]:queued?"queued":"unconfirmed",[path+".providerId"]:providerId}});
  return queued;
}
export async function notifyOwners(notice:Notice) {
  const {reference}=notice;
  const recipients = new Set(addresses());
  if (!recipients.size) return;
  for (const recipient of recipients) {
    try {
      const { db } = await bookingDatabase();
      const records = db.collection("enquiries");
      const id = recipientId(recipient);
      const config=await db.collection<{_id:string;muted:string[]}>("resortSettings").findOne({_id:"business"});
      if(config?.muted?.includes(recipient)) continue;
      const path = "ownerNotifications." + id;
      const filter = { "enquiry.reference": reference };
      const claim = await records.updateOne({ ...filter, [path]: { $exists: false } },
        { $set: { [path]: { state: "pending", at: new Date() } } });
      if (!claim.modifiedCount) continue;
      await dispatch(db,recipient,notice);
    } catch {
      console.error("booking.owner-notification.failed");
    }
  }
}
