import { createHash } from "node:crypto";
import { requestJson } from "@/lib/requestJson";
import { permits } from "@/lib/management/permissions";
import { audit, Invalid, type Data } from "@/lib/management/base";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
import { currentAdmin, login, logout, reportAdminFailure } from "@/lib/adminAuth";
import { pageSize, statuses, type Result, type Status } from "@/lib/adminTypes";
import { bookingDatabase } from "@/lib/bookingStore";
import { handle } from "@/lib/management/handlers";
import { analytics } from "@/lib/management/analytics";

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
const fail = (error: string, status = 400) => reply({ error }, status);

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  const local = process.env.NODE_ENV !== "production" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? "");
  if (!host || (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site")!=="same-origin") || request.headers.get("origin") !== (local ? request.nextUrl.protocol : "https:") + "//" + host ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail("Forbidden", 403);
  const data = await requestJson(request, 16384) as (Data & { action: string; page:number; revision:number; status:Status | "All" }) | null;
  if (!data || typeof data.action !== "string") return fail("Invalid request.");
  try {
    if (data.action === "login") {
      const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : local ? "127.0.0.1" : null;
      if (!ip || !isIP(ip)) return fail("Sign-in unavailable.", 503);
      const status = await login(data.email, data.key, ip);
      if (status === 429) return fail("Too many attempts. Try again in 15 minutes.", status);
      return status === 200 ? reply({ ok: true }) : fail("Check your email and access key.", 401);
    }
    const user = await currentAdmin();
    if (!user) return fail("Please sign in again.", 401);
    if (data.action === "logout") {
      await logout();
      await audit((await bookingDatabase()).db, user, "logout", "session");
      return reply({ ok: true });
    }
    if (!permits(user.role, data.action)) return fail("Insufficient permissions.", 403);
    const actor = user.email;
    const { db, limits } = await bookingDatabase();
    const window = Math.floor(Date.now()/60000);
    const bucket = data.action === "export" ? "export" : "requests";
    const counter = await limits.findOneAndUpdate(
      { _id: createHash("sha256").update([actor,bucket,window].join(":")).digest("hex") },
      { $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date((window+1)*60000) } },
      { upsert: true, returnDocument:"after" });
    if (!counter || counter.hits > (bucket === "export" ? 5 : 120)) return fail("Rate limit reached. Please wait a minute.",429);
    if (data.action === "analytics") return reply(await analytics({ db, user, data }));
    if (data.action !== "list") {
      const result = await handle({db,user,data});
      return result instanceof Response ? result : reply(result);
    }
    const records = db.collection("enquiries");
    const { status,page }=data;
    if ( typeof data.search !== "string" || data.search.length > 100 ||
        !Number.isSafeInteger(page) || page < 1 || page > 100000 ||
        (status !== "All" && !statuses.includes(status))) return fail("Invalid filters.");
    const term = data.search.trim().replace(/[.*+?^$()|{}\[\]\\]/g, "\\$&");
    const filter = {
      ...(status === "All" ? {} : { status }),
      ...(term ? { $or: ["reference", "booking.name", "booking.email", "booking.phone"].map(field =>
        ({ [field]: { $regex: term, $options: "i" } })) } : {}),
    };
    const sort = data.sort === "arrival" ? { "booking.checkIn": 1, reference: 1 } :
      { acceptedAt: data.sort === "oldest" ? 1 : -1, reference: 1 };
    // Never return session identifiers, OTP challenges or consent internals.
    const [result] = await records.aggregate([
      { $match: { "enquiry.reference": { $type: "string" } } },
      { $project: { _id: 0, reference: "$enquiry.reference", acceptedAt: "$enquiry.acceptedAt",
        channel: "$enquiry.channel", pricing: "$enquiry.pricing",
        booking: { name: "$enquiry.booking.name", email: "$enquiry.booking.email", phone: "$enquiry.booking.phone",
          notes: "$enquiry.booking.notes", guests:"$enquiry.booking.guests", checkIn: "$enquiry.booking.checkIn", checkOut: "$enquiry.booking.checkOut" },
        status: { $ifNull: ["$admin.status", "New"] }, revision: { $ifNull: ["$admin.revision", 0] },
        history: { $ifNull: ["$admin.history", []] } } },
      { $facet: {
        totals: [{ $group: { _id: "$status", n: { $sum: 1 } } }],
        matches: [{ $match: filter }, { $count: "n" }],
        rows: [{ $match: filter }, { $sort: sort }, { $skip: (page - 1) * pageSize }, { $limit: pageSize }],
      } },
    ], { maxTimeMS: 5000 }).toArray();
    const stats: Result["stats"] = { Total: 0, New: 0, Confirmed: 0, Pending: 0, Contacted: 0, Cancelled: 0 };
    for (const group of result.totals as { _id: Status; n: number }[]) {
      stats.Total += group.n;
      if (statuses.includes(group._id)) stats[group._id] = group.n;
    }
    return reply({ inventoryReady: !!await db.collection<{_id:string}>("resortSettings").findOne({_id:"inventory",approvedBy:{$type:"string"},rules:{$type:"object"}}), stats, count: result.matches[0]?.n ?? 0, rows: result.rows });
  } catch (error) {
    if (error instanceof Invalid) return fail(error.message,error.status);
    reportAdminFailure(data.action === "login" ? "login" : "request", error);
    return fail("Management service unavailable. Please retry.", 503);
  }
}
