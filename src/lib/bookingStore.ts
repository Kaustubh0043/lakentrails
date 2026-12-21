import {databaseTarget, privateSetting, permittedRoles, deliveryAllowed} from "./bookingEnvironment";
import { readFile } from "node:fs/promises";
import { mongo } from "mongoose";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import { emailAddress, quote, type Booking } from "./booking";
import { acknowledgement } from "./bookingEmails";
import policies from "./bookingPolicies.json";

const minute = 60000;
type RecordData = {
  _id: string; email: string; expiresAt?: Date; digest?: string; nonce?: string;
  attempts?: number; verifiedAt?: Date;
  enquiry?: { reference: string; booking: Omit<Booking, "guests"> & { guests: Booking["guests"] | { isLargeEvent: true } }; pricing: ReturnType<typeof quote>;
    adultDeclared: boolean; marketing: boolean; acceptedAt: Date; policyVersion: string; channel: string; acknowledgement: string };
  fingerprint?: string;
};

async function connect({uri,name,local,scope}:NonNullable<ReturnType<typeof databaseTarget>>) {
  const client = new mongo.MongoClient(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 5 });
  const db = client.db(name);
  const sessions = db.collection<RecordData>("enquiries");
  const limits = db.collection<{ _id: string; expiresAt: Date; hits: number; owner?: string }>("limits");
  try {
    if(scope!=="production"&&!local){
      const status=await db.command({connectionStatus:1});
      if(!permittedRoles(name,status.authInfo?.authenticatedUserRoles))throw new Error("Unverified test privileges");
    }
    await Promise.all([
      sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      sessions.createIndex({ fingerprint: 1 }, { unique: true, sparse: true }),
      limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    return { db, sessions, limits };
  } catch (error) {
    await client.close();
    throw error;
  }
}

let connection: ReturnType<typeof connect> | undefined;
let bound:{name:string;uri:string}|undefined;
export async function bookingDatabase(uri?:string) {
  const target=databaseTarget();
  if(!target||(uri!==undefined&&uri!==target.uri)||
    (bound&&(target.uri!==bound.uri||target.name!==bound.name)))throw new Error("Booking storage unavailable");
  bound=target;
  connection ??= connect(target).catch(error => { connection = undefined; bound=undefined; throw error; });
  return connection;
}

export async function bookingStore(uri: string, secret: string) {
  const { sessions, limits } = await bookingDatabase(uri);
  const hash = (...parts: string[]) => createHmac("sha256", secret).update(JSON.stringify(parts)).digest("hex");
  async function cancelIssue(token: string, email: string) {
    const owner = hash(token);
    // Never release a newer send's cooldown or the IP/email window counters.
    await Promise.all([
      sessions.deleteOne({ _id: owner, enquiry: { $exists: false } }),
      limits.deleteOne({ _id: hash("cooldown", email), owner }),
    ]);
  }
  return {
    cancelIssue,
    async allowed(kind: string, value: string, max: number) {
      const window = Math.floor(Date.now() / (15 * minute));
      const counter = await limits.findOneAndUpdate({ _id: hash(kind, value, String(window)) },
        { $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * 15 * minute) } },
        { upsert: true, returnDocument: "after" });
      return !!counter && counter.hits <= max;
    },
    async reset(token: string) {
      await sessions.deleteOne({ _id: hash(token), enquiry: { $exists: false } });
    },
    async issue(token: string, email: string) {
      const now = Date.now();
      try {
        await limits.updateOne({ _id: hash("cooldown", email), expiresAt: { $lte: new Date(now) } },
          { $set: { expiresAt: new Date(now + minute), hits: 1, owner: hash(token) } }, { upsert: true });
      } catch (error) {
        if (error instanceof mongo.MongoServerError && error.code === 11000) return null;
        throw error;
      }
      const code = randomInt(1000000).toString().padStart(6, "0");
      const nonce = randomUUID();
      const challenge = { email, nonce, digest: hash(token, email, nonce, code), attempts: 0,
        expiresAt: new Date(now + 5 * minute) };
      try {
        await sessions.replaceOne({ _id: hash(token), enquiry: { $exists: false } }, challenge, { upsert: true });
      } catch (error) {
        await cancelIssue(token, email);
        throw error;
      }
      return { code, nonce };
    },
    async verify(token: string, email: string, code: string) {
      // Reserve an attempt atomically. A resend or reset invalidates even in-flight comparisons.
      const _id = hash(token);
      const challenge = await sessions.findOneAndUpdate({
        _id, email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() }, digest: { $exists: true },
      }, { $inc: { attempts: 1 } });
      if (!challenge?.nonce) return false;
      const result = await sessions.updateOne({
        _id, email, digest: hash(token, email, challenge.nonce, code), expiresAt: { $gt: new Date() },
      }, {
        $unset: { digest: "", nonce: "", attempts: "" },
        $set: { verifiedAt: new Date(), expiresAt: new Date(Date.now() + 15 * minute) },
      });
      return result.modifiedCount === 1;
    },
    async submit(token: string, booking: Booking, policyVersion: string, channel: string, marketing: boolean) {
      const _id = hash(token);
      const email = booking.email;
      const snapshot = booking.guests.isLargeEvent ? { ...booking, guests: { isLargeEvent: true as const } } : booking;
      const fingerprint = hash("enquiry", JSON.stringify(snapshot));
      const enquiry = { booking: snapshot, pricing: quote(booking), policyVersion, channel, adultDeclared: true, marketing,
        acceptedAt: new Date(), reference: "LNT-" + randomUUID(), acknowledgement: "pending" };
      try {
        const result = await sessions.updateOne({
          _id, email, verifiedAt: { $exists: true }, expiresAt: { $gt: new Date() }, enquiry: { $exists: false },
        }, { $set: { enquiry, fingerprint }, $unset: { expiresAt: "" } });
        if (result.modifiedCount) return { enquiry, fresh: true };
      } catch (error) {
        if (!(error instanceof mongo.MongoServerError && error.code === 11000)) throw error;
        // An identical submission from another session requires its own verified email.
        const verified = await sessions.findOneAndDelete({ _id, email, verifiedAt: { $exists: true }, expiresAt: { $gt: new Date() } });
        if (verified) {
          const prior = await sessions.findOne({ fingerprint, email });
          if (prior?.enquiry) return { enquiry: prior.enquiry, fresh: false };
        }
      }
      const prior = await sessions.findOne({ _id, email, fingerprint });
      return prior?.enquiry ? { enquiry: prior.enquiry, fresh: false } : null;
    },
    async mark(reference: string, status: string) {
      await sessions.updateOne({ "enquiry.reference": reference }, { $set: { "enquiry.acknowledgement": status } });
    },
  };
}

export async function sendEmail(email: string, subject: string, message: { text: string; html: string }, key: string, accepted?: (id:string)=>void) {
  if(!deliveryAllowed(email))return false;
  const kind = key.startsWith("verify/") ? "verification" : key.startsWith("owner/") ? "owner" : "acknowledgement";
  const fail = (stage: string, status?: number) => {
    console.error("booking.mail.failed", { kind, stage, status });
    return false;
  };
  let stage = "configuration";
  try {
    const apiKey = privateSetting("RESEND_API_KEY")?.trim();
    const from = privateSetting("BOOKING_FROM_EMAIL")?.trim();
    const replyTo = emailAddress(privateSetting("BOOKING_REPLY_TO_EMAIL")?.trim() || policies.email);
    if (!apiKey || /\s/.test(apiKey)) return fail("api-key");
    if (!from || /[\r\n]/.test(from) || !emailAddress(from.match(/^[^<>]*<([^<>]+)>$/)?.[1] ?? from)) return fail("sender");
    if (!replyTo) return fail("reply-to");
    const logo = await readFile(process.cwd() + "/public/images/resort-mark.png", "base64").catch(() => {
      console.warn("booking.mail.logo-unavailable", { kind });
      return null;
    });
    stage = "network";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ from, reply_to: replyTo, to: [email], subject, text: message.text,
        html: logo ? message.html : message.html.replace(/<img src="cid:resort-mark"[^>]*>/, "Lake N Trails"),
        attachments: logo ? [{ filename: "lake-n-trails.png", content: logo, content_id: "resort-mark" }] : undefined }),
    });
    if (!response.ok) return fail("provider", response.status);
    stage = "response";
    const id=(await response.json()).id;
    if(typeof id!=="string"||!id)return fail(stage);
    accepted?.(id);
    return true;
  } catch (error) {
    return fail(error instanceof Error && error.name === "TimeoutError" ? "timeout" : stage);
  }
}

// Only the request that created the durable enquiry owns the email dispatch.
export async function acknowledgeEnquiry(store: Awaited<ReturnType<typeof bookingStore>>,
  saved: { enquiry: NonNullable<RecordData["enquiry"]>; fresh: boolean }) {
  const { enquiry, fresh } = saved;
  const { reference } = enquiry;
  let status = enquiry.acknowledgement;
  if (fresh) {
    const queued = await sendEmail(enquiry.booking.email, "Lake N Trails · Enquiry received · " + reference,
      acknowledgement(enquiry), "ack/" + reference);
    status = queued ? "queued" : "unconfirmed";
    // Keep the pending record for reconciliation if the status write fails.
    await store.mark(reference, status).catch(() => undefined);
  }
  return { reference, status };
}
