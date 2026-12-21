import { databaseTarget, privateSetting, deliveryAllowed } from "@/lib/bookingEnvironment";
import { createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { after, NextRequest, NextResponse } from "next/server";
import { notifyOwners } from "@/lib/notifyOwners";
import { priceSelection } from "@/lib/management/catalog";
import { Invalid } from "@/lib/management/base";
import { bookingDatabase } from "@/lib/bookingStore";
import { bookingError, emailAddress, phoneNumber, type Booking } from "@/lib/booking";
import policies from "@/lib/bookingPolicies.json";
import { publicationDates } from "@/lib/legal";
import { verificationEmail } from "@/lib/bookingEmails";
import { acknowledgeEnquiry, bookingStore, sendEmail } from "@/lib/bookingStore";

const version = createHash("sha256").update(JSON.stringify(policies)).digest("hex");
const requiredPolicies = ["privacy", "terms", "cancellation", "booking", "cookies", "safety", "pets", "trailmate", "support"];
const cookie = "lnt-booking";
const unavailable = "Online enquiries are temporarily unavailable. Please call +91 70584 34645.";
const invalid = "Verification expired or invalid. Request a new code.";
const limited = "Too many requests. Please wait 15 minutes and try again.";
const reply = (data: object, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => reply({ error }, status);

function settings() {
  const uri = databaseTarget()?.uri;
  const secret = privateSetting("BOOKING_OTP_SECRET");
  if ((process.env.NODE_ENV === "production" && process.env.VERCEL !== "1") ||
    !uri || !secret || secret.length < 32 || !privateSetting("RESEND_API_KEY") || !privateSetting("BOOKING_FROM_EMAIL") ||
    process.env.BOOKING_APPROVED_POLICY_SHA256 !== version || !policies.marketing.trim() ||
    !requiredPolicies.every(slug => policies.policies.some(p => p.slug === slug && p.approved === true && publicationDates(p) &&
      p.sections.length && p.sections.every(section => section.items.length && section.items.every(item => item.trim()))))) return null;
  return { uri, secret };
}

export const dynamic = "force-dynamic";
export function GET() {
  return reply({ version: settings() ? version : null });
}

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  const local = process.env.NODE_ENV !== "production" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host || "");
  if (!host || (origin !== "https://" + host && !(local && origin === "http://" + host)) ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail("Invalid request.", 403);
  const token = request.cookies.get(cookie)?.value || "";
  if (Number(request.headers.get("content-length")) > 16384) return fail("Request too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) return fail("Missing request body.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) {
      await reader.cancel();
      return fail("Request too large.", 413);
    }
    chunks.push(value);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return fail("Invalid request.");
  }
  if (!token && body?.action === "reset") return reply({ reset: true });
  const config = settings();
  const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : local ? "127.0.0.1" : null;
  if (!config || !ip || !isIP(ip)) return fail(unavailable, 503);
  try {
    const email = emailAddress(body?.email);
    if (!email) return fail("Enter a valid email address.");
    if(!deliveryAllowed(email))return fail(unavailable,503);
    const store = await bookingStore(config.uri, config.secret);
    if (!await store.allowed("ip", ip, 90)) return fail(limited, 429);
    if (body.action === "send" || body.action === "submit") {
      if (body.adult !== true) return fail("An adult must submit their own contact details.");
      if (body.version !== version) return fail("Please reload and review the updated policies.");
    }
    if (body.action === "send") {
      if (!await store.allowed("send-ip", ip, 20) || !await store.allowed("send-email", email, 5)) return fail(limited, 429);
      const session = randomBytes(32).toString("hex");
      const challenge = await store.issue(session, email);
      if (!challenge) return fail("Wait 60 seconds before requesting another code.", 429);
      let sent = false;
      try {
        sent = await sendEmail(email, "Lake N Trails · Verify your email",
          verificationEmail(challenge.code),
          "verify/" + challenge.nonce);
      } finally {
        if (!sent) await store.cancelIssue(session, email);
      }
      if (!sent) return fail("Could not confirm email dispatch. Please try again.", 502);
      if (token) await store.reset(token);
      const response = reply({ sent: true });
      response.cookies.set(cookie, session, { httpOnly: true, secure: !local, sameSite: "strict", path: "/api/booking", maxAge: 1800 });
      return response;
    }
    if (!/^[a-f0-9]{64}$/.test(token)) return fail(invalid, 401);
    if (body.action === "reset") {
      await store.reset(token);
      return reply({ reset: true });
    }
    if (body.action === "verify") {
      if (!await store.allowed("verify-email", email, 25)) return fail(limited, 429);
      if (typeof body.code !== "string" || !/^\d{6}$/.test(body.code) || !await store.verify(token, email, body.code))
        return fail("Incorrect or expired code. After five attempts, request a new code.", 401);
      return reply({ verified: true });
    }
    if (body.action !== "submit" || !["email", "whatsapp"].includes(body.channel)) return fail("Invalid request.");
    if (body.consent !== true || typeof body.marketing !== "boolean") return fail("Review and accept the current terms and cancellation policy.");
    const b = body.booking;
    const error = bookingError(b);
    if (error) return fail(error);
    if (emailAddress(b.email) !== email) return fail(invalid, 401);
    const { adults, childrenAbove5, childrenBelow5, infants, pets, isLargeEvent } = b.guests;
    const booking: Booking = {
      name: b.name.trim(), phone: phoneNumber(b.phone), email, experience: b.experience,
      checkIn: b.checkIn, checkOut: b.checkOut, notes: b.notes.trim(),
      guests: { adults, childrenAbove5, childrenBelow5, infants, pets, isLargeEvent },
    };
    const offer = await priceSelection((await bookingDatabase()).db,booking,b.offer);
    if (offer) booking.offer=offer;
    const saved = await store.submit(token, booking, version, body.channel, body.marketing);
    if (!saved) return fail(invalid, 401);
    if (saved.fresh) after(() => notifyOwners(saved.enquiry));
    return reply(await acknowledgeEnquiry(store, saved));
  } catch (err) {
    if(err instanceof Invalid)return fail(err.message,err.status);
    return fail("Could not confirm your request. Retry with the same details or call +91 70584 34645.", 503);
  }
}
