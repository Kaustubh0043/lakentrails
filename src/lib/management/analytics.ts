import { createHash } from "node:crypto";
import bundle from "../bookingPolicies.json";
import { collection, ensure, range, type Context } from "./base";
import type { mongo } from "mongoose";
import { metricDay, priorWindow, retentionDays, windowFor } from "./window";
import { publicationDates } from "../legal";

const fingerprint = createHash("sha256").update(JSON.stringify(bundle)).digest("hex");
export const days=retentionDays(bundle);
export const approved = () => days>0 && process.env.ADMIN_ANALYTICS_POLICY_SHA256 === fingerprint &&
  process.env.BOOKING_APPROVED_POLICY_SHA256 === fingerprint && bundle.policies.length===9 &&
  ["privacy","cookies"].every(slug=>bundle.policies.some(p=>p.slug===slug&&p.sections.some(s=>
    s.category==="Optional Lake N Trails analytics" && s.items.some(i=>i.includes(days+"-day"))))) &&
  bundle.policies.every(p=>publicationDates(p)&&p.publicationDate<=metricDay()&&p.effectiveDate<=metricDay());

export async function enabled(db:mongo.Db) {
  return approved() && !!await collection(db,"resortSettings").findOne({_id:"metrics",active:true,version:fingerprint,days});
}
export const policyVersion = () => fingerprint;
export async function analytics({db,data}:Context) {
  const {start,end}=range(data);
  const limit=windowFor(days||30);
  ensure(start>=limit.start && end<=limit.end,"Choose dates inside the analytics retention window.");
  const config=await collection(db,"resortSettings").findOne({_id:"metrics"});
  const active=approved()&&config?.active===true&&config.version===fingerprint&&config.days===days;
  const since=config?.since instanceof Date?metricDay(config.since.getTime()):null;
  const previous=active&&since?priorWindow(start,end,since>limit.start?since:limit.start):null;
  const rows=await db.collection("siteTotals").find({schema:2,day:{$gte:previous?.start??start,$lte:end},expiresAt:{$gt:new Date()}},
    {projection:{_id:0,day:1,signal:1,page:1,source:1,device:1,count:1},maxTimeMS:4000}).toArray();
  return {rows:rows.filter(r=>r.day>=start),previous:previous?rows.filter(r=>r.day<start):null,
    enabled:!!active,approved:approved(),since,days:days||30};
}
