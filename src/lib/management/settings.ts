import { accounts, bootstrapOwner, sessions } from "../adminAuth";
import { emailAddress,phoneNumber } from "../booking";
import bundle from "../bookingPolicies.json";
import { addresses } from "../notifyOwners";
import { roles } from "./permissions";
import { audit,collection,ensure,field,transaction,type Context } from "./base";
import { approved,enabled,policyVersion,days } from "./analytics";

export async function settings({db,user,data}:Context){
  const config=collection(db,"resortSettings"),access=collection(db,"adminAccess");
  const recipients=addresses();
  if(data.action==="account"){
    const target=emailAddress(data.email);
    ensure(target&&accounts().includes(target)&&target!==user.email,"Choose a different provisioned account.");
    const role=roles.find(r=>r===data.role);
    ensure(role&&typeof data.disabled==="boolean","Check account settings.");
    ensure(!bootstrapOwner(target)||(role==="Owner"&&!data.disabled),"Bootstrap owners can only be changed through the server configuration.");
    const disabled=data.disabled;
    const jar=await sessions();
    await transaction(async session=>{
      await access.updateOne({_id:target},{$set:{role,disabled},$inc:{revision:1}},{session,upsert:true});
      await jar.deleteMany({email:target},{session});
      await audit(db,user,"role "+role+(disabled?" disabled":" enabled")+" · sessions revoked",target,session);
    });
    return {ok:true};
  }
  if(data.action==="preferences"){
    const email=emailAddress(data.email),phone=phoneNumber(field(data.phone,30)),name=field(data.name),address=field(data.address,300);
    const muted=data.muted;
    ensure(email&&phone&&Array.isArray(muted)&&muted.every(r=>recipients.includes(r)),"Check contacts and recipients.");
    const proposedDays=Number(data.days);
    ensure(Number.isInteger(proposedDays)&&proposedDays>=1&&proposedDays<=366,"Choose 1 to 366 days.");
    const active=data.active===true;
    ensure(!active||(proposedDays===days&&approved()),"Approval of the current policy bundle is required.");
    await transaction(async session=>{
      await config.updateOne({_id:"business"},{$set:{name,email,phone,address,muted}},{session,upsert:true});
      const old=await config.findOne({_id:"metrics"},{session});
      ensure((old?.revision??0)===data.metricsRevision,"Preferences changed. Refresh and review before saving.",409);
      const since=active&&(!old?.active||old.version!==policyVersion())?new Date():old?.since??null;
      await config.updateOne({_id:"metrics"},{$set:{active,version:policyVersion(),days,since,proposedDays},$inc:{revision:1}},{session,upsert:true});
      await db.collection("adminAudit").insertOne({actor:user.email,action:"preferences",at:new Date(),target:name,muted,active,days,proposedDays,version:policyVersion(),address,phone,email},{session});
    });
    return {ok:true};
  }
  const business=await config.findOne({_id:"business"})??{name:"Lake N Trails Exotic Glamping",email:bundle.email,phone:bundle.phone,address:"Adoshi Dam, Mandad Atkargaon, Khopoli 410203 India",muted:[]};
  const members=await Promise.all(accounts().map(async email=>{
    const entry=await access.findOne({_id:email}),fixed=bootstrapOwner(email);
    return {email,fixed,self:user.email===email,role:fixed?"Owner":entry?.role??"Administrator",disabled:!fixed&&!!entry?.disabled};
  }));
  const events=await db.collection("adminAudit").find({},{projection:{actor:1,action:1,target:1,at:1}}).sort({at:-1}).limit(100).toArray();
  const metrics=await config.findOne({_id:"metrics"});
  return {business,recipients,members,events,metricsRevision:metrics?.revision??0,proposedDays:metrics?.proposedDays??(days||30),days:days||30,active:await enabled(db),approved:approved()};
}
