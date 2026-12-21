import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const date = process.argv[2];
if (
  !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
  new Date(date).toISOString().slice(0, 10) !== date
)
  throw new Error("Provide the proposed publication date as YYYY-MM-DD.");
const source = JSON.parse(readFileSync("src/lib/bookingPolicies.json", "utf8"));
const additions = {
  privacy: [
    "If you opt in to website analytics, Lake N Trails also measures how guests use the website. We count page views, visits, WhatsApp link clicks, successful verification code requests, completed email verifications, submitted enquiries and TrailMate replies. We record the page category, broad screen size and referral category where available.",
    "Our own analytics records exclude contact details, IP addresses, verification codes, chat messages, full links and personal identifiers. We do not fingerprint visitors. We estimate visits by browser tab and day, so one person may account for several visits.",
    "We do not attach an enquiry reference, customer number or booking identifier to these events. We do not use them to build guest profiles. When very few guests are active, someone with access to separate records might infer who took an action from its timing.",
    "We automatically expire individual analytics events and combined statistics on a rolling 30-day schedule. Expired information is excluded from reports while routine deletion completes. Vercel Analytics has its own retention practices. This schedule applies only to our first-party website analytics. It does not change how long we keep bookings, payments, correspondence or other business records.",
  ],
  cookies: [
    "If you choose website analytics, Lake N Trails measures activity on this site separately from Vercel Analytics. A browser preference records your choice. Our consent cookie lasts up to 24 hours from each refresh. We renew it when the website checks your saved permission or you accept analytics. Withdrawing permission removes it. A tab stores the date of your visit to avoid counting every page as a new visit. Neither value identifies you.",
    "We group views by page category and screen size. We may recognise sources such as Instagram, Google or WhatsApp from a referring website or campaign label. Visits without that information may include direct visits and visits from apps. We count WhatsApp clicks, verification requests and completions, booking enquiries and TrailMate replies without storing codes, messages or contact details in our analytics.",
    "Our individual events and combined statistics expire automatically on a rolling 30-day schedule. You can withdraw consent in Cookie Settings at any time. This stops new collection. Earlier events expire on schedule. Our 30-day period does not apply to Vercel Analytics, which has its own retention practices.",
  ],
};
const folder = "docs/analytics-review";
mkdirSync(folder, { recursive: true });
const hash = (b) =>
  createHash("sha256").update(JSON.stringify(b)).digest("hex");
const draft = structuredClone(source);
draft.analyticsDays = 30;
for (const p of draft.policies) {
  if (!Object.hasOwn(additions, p.slug)) continue;
  if (p.sections.some((s) => s.category === "Optional Lake N Trails analytics"))
    throw new Error("Revision already present");
  if(p.slug==="privacy")p.sections.splice(2,0,{
    category:"Managing your booking and payments",
    items:[
      "Authorised staff use our reservation system to manage enquiries, guest contact details, booking history, arrivals, cancellations and follow-up. We record administrative changes to support accountability and resolve questions.",
      "We record payments made outside the website, including amounts, dates, payment methods, transaction references, refunds and outstanding balances. Our website does not collect payments online or store card credentials. Please do not send card details in messages or booking notes.",
      "Booking, payment and administrative records follow separate business and legal retention requirements. The analytics retention period does not apply to them. We may retain records of confirmed and cancelled stays and related transactions where required by law. Access is limited according to staff responsibilities."
    ]
  });
  if(p.slug==="cookies")p.sections[1].items.push("For authorised staff, a separate secure sign-in cookie lasts up to eight hours. Signing out ends the session sooner.");
  p.sections.splice(-1, 0, {
    category: "Optional Lake N Trails analytics",
    items: additions[p.slug],
  });
  Object.assign(p, {
    approved: false,
    publicationDate: date,
    effectiveDate: date,
    lastUpdated: date,
  });
  writeFileSync(
    join(folder, p.slug + ".md"),
    [
      "# " + p.title,
      "**Draft – Pending Resort Approval**",
      "Proposed publication, effective and last updated dates · " + date,
      ...p.sections.flatMap((s) => ["## " + s.category, ...s.items]),
      source.email + " · " + source.phone,
    ].join("\n\n") + "\n",
  );
}
writeFileSync(
  join(folder, "draft.json"),
  JSON.stringify(draft, null, 2) + "\n",
);
console.log("Current", hash(source), "Draft only", hash(draft));
