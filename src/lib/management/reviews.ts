import { Types } from "mongoose";
import { reviewsAvailable } from "../bookingEnvironment";
import { connectToDatabase } from "../db";
import Review from "@/models/Review";
import { ensure,field,type Context } from "./base";
export function moderationEnabled(){
  return process.env.ADMIN_REVIEW_MODERATION==="true" && reviewsAvailable();
}
export async function reviews({data,user}:Context){
  if(!moderationEnabled()){
    ensure(data.action==="reviews","Review moderation is disconnected.",503);
    return {disabled:true,rows:[]};
  }
  const conn=await connectToDatabase();
  const records=conn.connection.db!.collection(Review.collection.name);
  if(data.action==="moderate"){
    const id=field(data.id);
    const state=field(data.state);
    ensure(/^[a-f0-9]{24}$/.test(id)&&["Approved","Rejected","Pending"].includes(state),"Invalid review.");
    const note=field(data.note,500,false);
    const result=await records.updateOne({_id:new Types.ObjectId(id),moderationRevision:data.revision===0?{$exists:false}:Number(data.revision)},
      {$set:{isApproved:state==="Approved",moderationState:state},$inc:{moderationRevision:1},
        $push:{moderationLog:{at:new Date(),actor:user.email,note,state}}} as import("mongoose").mongo.Document);
    ensure(result.modifiedCount,"Refresh to see the latest review.",409);
    return {ok:true};
  }
  const page=Number(data.reviewPage??1);
  ensure(Number.isSafeInteger(page)&&page>0&&page<=100000,"Invalid page.");
  const rows=await records.find({},{projection:{name:1,text:1,rating:1,createdAt:1,isApproved:1,moderationRevision:1,moderationState:1}})
    .sort({createdAt:-1}).skip((page-1)*20).limit(21).toArray();
  return {disabled:false,rows:rows.slice(0,20),more:rows.length>20};
}
