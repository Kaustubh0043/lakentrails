import { NextRequest } from "next/server";
import { bookingDatabase } from "@/lib/bookingStore";
import { expiry, metricDay } from "@/lib/management/window";
import { approved, enabled,days } from "@/lib/management/analytics";
import { collection, transaction } from "@/lib/management/base";
import { paths, sources, devices, signals,productionHosts,automated,consentCookie } from "@/lib/management/metrics";
import { requestJson } from "@/lib/requestJson";

let indexes: Promise<unknown> | undefined;
export async function POST(req: NextRequest) {
  const done = () => new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
  const host=req.nextUrl.hostname;
  const agent=req.headers.get("user-agent");
  if (!approved() || process.env.VERCEL_ENV!=="production" || !productionHosts.includes(host) ||
      req.headers.get("origin")!=="https://"+host || req.headers.get("sec-fetch-site")!=="same-origin" ||
      !agent || automated.test(agent) || req.cookies.has("__Host-lnt-admin") || req.cookies.has("lnt-admin") ||
      req.cookies.get(consentCookie)?.value!=="v2") return done();
  const body = await requestJson(req,512) as Record<string,string> & {consent:boolean} | null;
  if (body?.consent !== true || Object.keys(body).length!==5 || !signals.some(s=>s===body.signal) || !paths.includes(body.page) ||
    !sources.includes(body.source) || !devices.includes(body.device)) return done();
  try {
    const {db,limits}=await bookingDatabase();
    if (!await enabled(db)) return done();
    const now=Date.now();
    const cap=await limits.findOneAndUpdate({_id:"metrics:"+Math.floor(now/60000)},{$inc:{hits:1},$setOnInsert:{expiresAt:new Date(now+120000)}},{upsert:true,returnDocument:"after"});
    if (!cap || cap.hits>600) return done();
    const raw=db.collection("siteEvents"), totals=collection(db,"siteTotals");
    indexes ??= Promise.all([raw.createIndex({expiresAt:1},{expireAfterSeconds:0}),totals.createIndex({expiresAt:1},{expireAfterSeconds:0}),totals.createIndex({schema:1,day:1})]).catch(e=>{indexes=undefined;throw e});
    await indexes;
    const day=metricDay(now);
    const {signal,page,device,source}=body;
    // Only visit sources and view breakdowns are used in reports.
    const fields={schema:2,day,signal,...(signal==="view"?{page,device}:signal==="visit"?{source}:{})};
    const expiresAt=expiry(now,days);
    await transaction(async session=>{
      await raw.insertOne({...fields,expiresAt},{session});
      await totals.updateOne({_id:Object.values(fields).join(":")},{$setOnInsert:fields,$min:{expiresAt},$inc:{count:1}},{session,upsert:true});
    });
  } catch { /* No request payload logging. */ }
  return done();
}
