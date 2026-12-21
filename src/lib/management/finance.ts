import { resortToday } from "../booking";
import { audit, collection, day, ensure, field, transaction, type Context } from "./base";

export async function recordPayment({db,user,data}:Context){
  const target=field(data.target),method=field(data.method),date=day(data.date),key=field(data.key);
  const reference=field(data.reference,60).toUpperCase();
  ensure(/^[A-Z0-9_-]+$/.test(reference)&&!/[0-9]{13,}/.test(reference.replace(/[-_]/g,"")),"Use a short receipt ID. Do not enter card or account numbers.");
  ensure(["Cash","UPI","Bank transfer","Card terminal","Other"].includes(method)&&date<=resortToday()&&/^[a-f0-9-]{36}$/.test(key),"Check the payment method and date.");
  const value=field(data.amount,14);
  ensure(/^\d+(\.\d{1,2})?$/.test(value)&&Number(value)>0&&Number.isSafeInteger(Math.round(Number(value)*100)),"Enter a positive rupee amount with at most two decimal places.");
  ensure(typeof data.refund==="boolean","Select a payment or refund.");
  const paise=Math.round(Number(value)*100)*(data.refund===true?-1:1);
  return transaction(async session=>{
    const records=collection(db,"enquiries");
    const row=await records.findOne({"enquiry.reference":target,"admin.status":"Confirmed"},{session});
    ensure(row&&typeof row.admin.value==="number","Select a confirmed reservation.");
    const payments=row.admin.payments??[];
    const prior=payments.find((p:{key:string})=>p.key===key);
    if(prior){
      ensure(prior.reference===reference&&prior.method===method&&prior.date===date&&Math.round(prior.amount*100)===paise,
        "The payment request changed. Refresh and check the ledger.",409);
      return {ok:true};
    }
    const received=Math.round((row.admin.received??0)*100)+paise;
    ensure(received>=0&&received<=Math.round(row.admin.value*100),"Payment exceeds balance or refund exceeds receipts.");
    const receipt=await collection(db,"paymentReceipts").updateOne({_id:reference},{$setOnInsert:{target,key}},{upsert:true,session});
    ensure(receipt.upsertedCount,"Receipt already recorded.",409);
    const entry={amount:paise/100,method,date,key,reference,at:new Date(),actor:user.email,type:paise<0?"Refund":received===Math.round(row.admin.value*100)?"Settlement":"Advance"};
    await records.updateOne({_id:row._id},{$set:{"admin.received":received/100,"admin.payments":[...payments,entry]}},{session});
    await audit(db,user,paise<0?"refund":"payment",target,session);
    return {ok:true};
  });
}
