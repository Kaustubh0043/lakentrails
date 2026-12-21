import { audit, collection, ensure, field, transaction, type Context } from "./base";

export async function customers({db,data}:Context){
  const search=field(data.search??"",80,false);
  const term=search.replace(/[.*+?^$()|{}[\]\\]/g,"\\$&");
  const page=Number(data.customerPage??1);
  ensure(Number.isSafeInteger(page)&&page>0&&page<=100000,"Invalid page.");
  const [groups]=await db.collection("enquiries").aggregate([
    {$match:{"enquiry.reference":{$exists:true}}},
    {$sort:{"enquiry.acceptedAt":-1}},
    {$group:{_id:{$cond:[{$gt:["$enquiry.booking.email",""]},"$enquiry.booking.email","$enquiry.booking.phone"]},
      name:{$first:"$enquiry.booking.name"},phone:{$first:"$enquiry.booking.phone"},email:{$first:"$enquiry.booking.email"},
      recent:{$first:"$enquiry.acceptedAt"},
      visits:{$push:{reference:"$enquiry.reference",arrival:"$enquiry.booking.checkIn",package:"$enquiry.pricing.packageName",
        status:{$ifNull:["$admin.status","New"]},marketing:"$enquiry.marketing",legalHold:"$admin.legalHold",
        protected:{$or:["$admin.everConfirmed",{$in:["$admin.status",["Confirmed","Cancelled"]]},{$gt:[{$size:{$ifNull:["$admin.payments",[]]}},0]},{$in:["Cancelled",{$ifNull:["$admin.history.to",[]]}]}]},
        reviewAt:{$dateAdd:{startDate:"$enquiry.acceptedAt",unit:"month",amount:12,timezone:"Asia/Kolkata"}}}}}},
    {$match:{...(term?{$or:["name","email","phone","visits.reference"].map(k=>({[k]:{$regex:term,$options:"i"}}))}:{}),
      ...(data.due===true?{visits:{$elemMatch:{protected:false,legalHold:{$ne:true},reviewAt:{$lte:new Date()}}}}:{})}},
    {$sort:{recent:-1,_id:1}},{$facet:{rows:[{$skip:(page-1)*20},{$limit:20}],total:[{$count:"n"}]}}
  ],{maxTimeMS:5000}).toArray();
  return {rows:groups.rows,count:groups.total[0]?.n??0};
}
export async function privacy({db,data,user}:Context){
  ensure(user.role==="Owner","Owner access required.",403);
  const target=field(data.target),operation=field(data.operation);
  ensure(["hold","release","withdraw","delete"].includes(operation)&&data.reviewed===true,"Verify the request and applicable retention obligations.");
  return transaction(async session=>{
    const records=collection(db,"enquiries");
    const row=await records.findOne({"enquiry.reference":target},{session});
    ensure(row,"Enquiry no longer available.",409);
    if(operation==="delete"){
      ensure(!row.admin?.legalHold&&!row.admin?.everConfirmed&&!["Confirmed","Cancelled"].includes(row.admin?.status)&&!row.admin?.history?.some((h:{to:string})=>h.to==="Cancelled")&&!row.admin?.payments?.length&&!row.admin?.received,"Protected records require separate legal review.");
      ensure(data.confirm===target,"Type the exact reference to confirm.");
      await records.deleteOne({_id:row._id},{session});
    }else{
      const set=operation==="withdraw"?{"enquiry.marketing":false,"admin.withdrawnAt":new Date()}:{"admin.legalHold":operation==="hold"};
      await records.updateOne({_id:row._id},{$set:set,$inc:{"admin.revision":1}},{session});
    }
    await audit(db,user,"privacy "+operation,target,session);
    return {ok:true};
  });
}
