// Optional integration suite. Run with a local mongod binary and esbuild available via NODE_PATH.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
if (!process.env.MONGOD_BINARY)
  throw Error("Set MONGOD_BINARY to the local test binary.");
const es = require("esbuild");
const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  cp = require("child_process"),
  assert = require("node:assert/strict"),
  { MongoClient } = require("mongodb");
const { NextRequest } = require("next/server");
const { randomUUID, randomBytes, createHash } = require("crypto");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 30000 + Math.floor(Math.random() * 8000),
  host = "127.0.0.1:" + port;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lnt-metrics-"));
const child = cp.spawn(
  process.env.MONGOD_BINARY,
  [
    "--dbpath",
    dir,
    "--bind_ip",
    "127.0.0.1",
    "--port",
    String(port),
    "--replSet",
    "isolated",
    "--setParameter",
    "ttlMonitorSleepSecs=1",
    "--oplogSize",
    "40",
  ],
  { stdio: "ignore", windowsHide: true },
);
const uri = "mongodb://" + host + "/?directConnection=true";
const c = new MongoClient(uri, { serverSelectionTimeoutMS: 18000 });
let api;
const owner = "owner@example.invalid";
const secret = randomBytes(32).toString("hex");
const hash = (v) => createHash("sha256").update(v).digest("hex");
const user = { role: "Owner", email: owner },
  jar = new Map();
const draft = require("../../docs/analytics-review/draft.json");
const fixture = {
  ...draft,
  policies: draft.policies.map((p) => ({
    ...p,
    approved: true,
    publicationDate: "2026-01-01",
    effectiveDate: "2026-01-01",
    lastUpdated: "2026-01-01",
  })),
  fixture: "isolated",
};
Object.assign(process.env, {
  TEST_BOOKING_MONGODB_URI: uri,
  TEST_BOOKING_ACCESS: "lakentrails_bookings_development",
  TEST_MAIL_RECIPIENTS: owner,
  VERCEL_ENV: "development",
  TEST_ADMIN_ACCOUNTS_JSON: JSON.stringify({ [owner]: hash(secret) }),
  TEST_ADMIN_OWNER_EMAILS: owner,
  ADMIN_ANALYTICS_POLICY_SHA256: hash(JSON.stringify(fixture)),
  BOOKING_APPROVED_POLICY_SHA256: hash(JSON.stringify(fixture)),
  NODE_ENV: "development",
  TEST_BOOKING_OWNER_EMAILS: owner,
  TEST_BOOKING_FROM_EMAIL: "sender@example.invalid",
  TEST_BOOKING_REPLY_TO_EMAIL: owner,
  TEST_RESEND_API_KEY: "fixture",
});
globalThis.fetch = async () => {
  throw Error("External requests disabled in tests");
};
const run = async () => {
  await c.connect();
  const opts = await c.db("admin").command({ getCmdLineOpts: 1 });
  assert.equal(path.resolve(opts.parsed.storage.dbPath), path.resolve(dir));
  await c.db("admin").command({
    replSetInitiate: { _id: "isolated", members: [{ _id: 0, host }] },
  });
  for (let i = 0; i < 60; i++) {
    if ((await c.db("admin").command({ hello: 1 })).isWritablePrimary) break;
    await wait(200);
  }
  process.env.METRIC_TEST_STAGE = "production";
  const build = await es.build({
    define: { "process.env.VERCEL_ENV": "process.env.METRIC_TEST_STAGE" },
    stdin: {
      resolveDir: process.cwd(),
      contents: `
export * from "./src/lib/management/customers";export * from "./src/lib/bookingStore";export * from "./src/lib/management/analytics";
export * from "./src/lib/management/reservations";export * from "./src/lib/management/finance";
export * from "./src/lib/management/settings";export * from "./src/lib/management/inbox";
export {POST as metrics} from "./src/app/api/metrics/route";export {POST as admin} from "./src/app/api/admin/route";
`,
    },
    packages: "external",
    platform: "node",
    write: false,
    bundle: true,
    plugins: [
      {
        name: "isolated",
        setup(b) {
          b.onLoad({ filter: /bookingPolicies\.json$/ }, () => ({
            contents: JSON.stringify(fixture),
            loader: "json",
          }));
          b.onResolve({ filter: /^(server-only|next\/headers)$/ }, (a) => ({
            namespace: "fixture",
            path: a.path,
          }));
          b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
            contents: "export const cookies=async()=>globalThis.jar;",
          }));
        },
      },
    ],
  });
  globalThis.jar = {
    get: (k) => ({ value: jar.get(k) }),
    set: (k, v) => jar.set(k, v),
  };
  const lib = path.resolve(
    "node_modules/.cache/lnt-test-" + randomUUID() + ".cjs",
  );
  fs.mkdirSync(path.dirname(lib), { recursive: true });
  try {
    fs.writeFileSync(lib, build.outputFiles[0].text, { flag: "wx" });
    api = require(lib);
  } finally {
    if (fs.existsSync(lib)) fs.unlinkSync(lib);
  }
  const { db } = await api.bookingDatabase(),
    ctx = (data) => ({ db, user, data });
  assert.equal(db.databaseName, "lakentrails_bookings_development");
  // Same disposable loopback replica and transaction client, separate Preview fixtures.
  const preview=db.client.db("lakentrails_bookings_preview");
  const testCtx=data=>({db:preview,user,data});
  const refs=[randomUUID(),randomUUID()].map(id=>"LNT-"+id);
  const enquiries=preview.collection("enquiries");
  await enquiries.insertMany(refs.map(reference=>({enquiry:{reference,booking:{
    experience:"stay-package",checkIn:"2031-03-04",checkOut:"2031-03-05",
    guests:{adults:2,childrenAbove5:0,childrenBelow5:0,infants:0}
  }}})));
  const change=(reference,warningToken)=>testCtx({reference,revision:0,status:"Confirmed",
    value:1000,note:"",acknowledge:!!warningToken,warningToken});
  await assert.rejects(api.update({...change(refs[0]),user:{...user,role:"Staff"}}),/Manager access/);
  const first=await api.update(change(refs[0]));
  const second=await api.update(change(refs[1]));
  assert(first.warningToken && second.warningToken);
  assert.equal(await enquiries.countDocuments({"admin.status":"Confirmed"}),0);
  assert((await api.update(change(refs[0],first.warningToken))).ok);
  const stale=await api.update(change(refs[1],second.warningToken));
  assert(!stale.ok&&stale.warnings.some(w=>w.includes("overlap")));
  assert((await api.update(change(refs[1],stale.warningToken))).ok);
  assert.equal(await preview.collection("adminAudit").countDocuments({action:/Availability acknowledged/}),2);
  assert.equal(await enquiries.countDocuments({"admin.history.0.acknowledged.0":{$exists:true}}),2);
  await assert.rejects(api.inventory(testCtx({save:true,revision:0,approved:true,overnight:3})),/Guest limit/);
  await api.inventory(testCtx({save:true,revision:0,approved:true,overnight:4}));
  const extra=[randomUUID(),randomUUID()].map(id=>"LNT-"+id);
  await enquiries.insertMany(extra.map(reference=>({enquiry:{reference,booking:{
    experience:"stay-package",checkIn:"2031-03-10",checkOut:"2031-03-11",
    guests:{adults:3,childrenAbove5:0,childrenBelow5:0,infants:0}
  }}})));
  const pending=await Promise.all(extra.map(id=>api.update(change(id))));
  const concurrent=await Promise.allSettled(extra.map((id,i)=>api.update(change(id,pending[i].warningToken))));
  assert.equal(concurrent.filter(item=>item.status==="fulfilled"&&item.value.ok).length,1);
  assert(concurrent.some(item=>item.status==="rejected"&&/Guest limit/.test(item.reason.message)));
  console.log("Preview manual acknowledgement, stale warning, audit and partial safety limits OK");
  if(process.argv.includes("--preview-only"))return;
  assert(api.approved());
  const correct = process.env.BOOKING_APPROVED_POLICY_SHA256;
  process.env.BOOKING_APPROVED_POLICY_SHA256 = "invalid";
  assert(!api.approved());
  process.env.BOOKING_APPROVED_POLICY_SHA256 = correct;
  await assert.rejects(api.bookingDatabase("mongodb://127.0.0.1:1/"));
  assert.equal(
    await api.sendEmail(
      "blocked@example.invalid",
      "fixture",
      { text: "", html: "" },
      "test",
    ),
    false,
  );
  const admin = (action, extra = {}, origin = "http://localhost") =>
    api.admin(
      new NextRequest("http://localhost/api/admin", {
        method: "POST",
        headers: {
          host: "localhost",
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action, ...extra }),
      }),
    );
  assert.equal((await admin("list")).status, 401);
  assert.equal((await admin("list", {}, "http://other.invalid")).status, 403);
  assert.equal(
    (await admin("login", { email: owner, key: secret })).status,
    200,
  );
  assert.equal((await admin("settings")).status, 200);
  process.env.TEST_ADMIN_OWNER_EMAILS = "";
  assert.equal((await admin("settings")).status, 401);
  assert.equal(
    (await admin("login", { email: owner, key: secret })).status,
    200,
  );
  assert.equal(
    (await admin("list", { page: 1, status: "All", search: "" })).status,
    200,
  );
  for (const op of [
    "export",
    "preferences",
    "account",
    "inventory",
    "publish",
    "rollback",
    "archive",
    "privacy",
    "retry",
  ])
    assert.equal((await admin(op)).status, 403);
  assert.equal((await admin("logout")).status, 200);
  assert.equal((await admin("list")).status, 401);
  await db
    .collection("adminAccess")
    .insertOne({ _id: owner, role: "Staff", revision: 1 });
  assert.equal(
    (await admin("login", { email: owner, key: secret })).status,
    200,
  );
  for (const a of [
    "analytics",
    "inventory",
    "preferences",
    "account",
    "payment",
    "payments",
    "retry",
    "export",
    "privacy",
    "publish",
    "archive",
    "rollback",
    "delivery",
    "draft",
    "reviews",
    "reports",
  ])
    assert.equal((await admin(a)).status, 403);
  await db
    .collection("adminSessions")
    .updateMany({}, { $set: { expiresAt: new Date(0) } });
  assert.equal((await admin("list")).status, 401);
  const attempts = await Promise.all(
    Array.from({ length: 8 }, () =>
      admin("login", { email: "limits@example.invalid", key: "invalid" }),
    ),
  );
  assert.equal(attempts.filter((r) => r.status === 429).length, 2);
  console.log("auth, origin, revocation, expiry and permissions OK");
  const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const body = {
    signal: "view",
    page: "/book",
    consent: true,
    source: "Direct / unknown",
    device: "Mobile",
  };
  const send = (
    payload = body,
    cookie = "__Host-lnt-metrics=v2",
    agent = "Safari",
  ) =>
    api.metrics(
      new NextRequest("https://lakentrails.in/api/metrics", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "sec-fetch-site": "same-origin",
          "user-agent": agent,
          origin: "https://lakentrails.in",
          cookie,
        },
        body: JSON.stringify(payload),
      }),
    );
  await send();
  const prefs = {
    action: "preferences",
    name: "Isolated",
    phone: "+919999999999",
    address: "Test",
    email: owner,
    muted: [],
    active: true,
    days: 30,
    metricsRevision: 0,
  };
  await api.settings(ctx(prefs));
  assert(await api.enabled(db));
  await assert.rejects(api.settings(ctx(prefs)));
  const events = db.collection("siteEvents"),
    totals = db.collection("siteTotals");
  await send({ ...body, consent: false });
  await send(body, "");
  await send(body, undefined, "bot");
  await send(body, "__Host-lnt-metrics=v2; __Host-lnt-admin=test");
  await send({ ...body, extra: "ignored" });
  assert.equal(await events.countDocuments(), 0);
  process.env.METRIC_TEST_STAGE = "preview";
  await send();
  assert.equal(await events.countDocuments(), 0);
  process.env.METRIC_TEST_STAGE = "production";
  await send();
  await Promise.all([send(), send()]);
  assert.equal(await events.countDocuments(), 3);
  assert.equal((await totals.findOne()).count, 3);
  for (const col of [events, totals]) {
    const item = await col.findOne();
    assert(Math.abs(item.expiresAt - Date.now() - 30 * 86400000) < 30000);
    assert((await col.indexes()).some((i) => i.expireAfterSeconds === 0));
    await col.insertOne({ schema: 2, day, expiresAt: new Date(0), count: 99 });
  }
  const result = await api.analytics(ctx({ start: day, end: day }));
  assert.equal(result.rows.length, 1);
  await assert.rejects(
    api.analytics(ctx({ start: "2026-01-01", end: "2026-01-02" })),
  );
  await api.settings(ctx({ ...prefs, active: false, metricsRevision: 1 }));
  await send();
  assert.equal(await events.countDocuments({ signal: "view" }), 3);
  for (let i = 0; i < 40 && (await totals.countDocuments({ count: 99 })); i++)
    await wait(200);
  assert.equal(await totals.countDocuments({ count: 99 }), 0);
  assert.equal(await events.countDocuments({ expiresAt: new Date(0) }), 0);
  console.log(
    "consent, disable, admin exclusion, TTL deletion, concurrent aggregate and date bounds OK",
  );
  const store = await api.bookingStore(uri, secret);
  const b = {
    name: "Test",
    experience: "stay-package",
    guests: {
      adults: 2,
      childrenAbove5: 0,
      childrenBelow5: 0,
      infants: 0,
      pets: 0,
      isLargeEvent: false,
    },
    email: owner,
    phone: "+919999999999",
    checkIn: "2030-01-01",
    checkOut: "2030-01-02",
    notes: "",
  };
  const expired = randomUUID();
  const old = await store.issue(expired, "expired@example.invalid");
  await db
    .collection("enquiries")
    .updateOne(
      { email: "expired@example.invalid" },
      { $set: { expiresAt: new Date(0) } },
    );
  assert(!(await store.verify(expired, "expired@example.invalid", old.code)));
  const code = await store.issue(secret, owner);
  assert(await store.verify(secret, owner, code.code));
  assert(!(await store.verify(secret, owner, code.code)));
  const saved = await store.submit(secret, b, "test", "email", false);
  assert(saved.fresh);
  assert.equal(
    (await store.submit(secret, b, "test", "email", false)).fresh,
    false,
  );
  const ref = saved.enquiry.reference,
    ref2 = "LNT-" + randomUUID();
  await db
    .collection("enquiries")
    .insertOne({ enquiry: { ...saved.enquiry, reference: ref2 } });
  const confirm = (reference) =>
    api.update(
      ctx({
        reference,
        revision: 0,
        status: "Confirmed",
        units: ["T1"],
        value: 1000,
        note: "",
      }),
    );
  assert((await confirm(ref)).warningToken);
  await api.inventory(
    ctx({
      approved: true,
      save: true,
      revision: 0,
      day: 1,
      overnight: 2,
      combined: 2,
      shared: true,
      tents: 1,
      rooms: 0,
      other: 0,
      adults: 2,
      children: 1,
      group: 6,
      maxGroup: 8,
      approveGroups: true,
      allowExclusive: false,
      countChildren: true,
      countInfants: false,
      arrival: "15:00",
      departure: "11:00",
      dayStart: "09:00",
      dayEnd: "18:00",
      blocks: [],
    }),
  );
  const race = await Promise.allSettled([confirm(ref), confirm(ref2)]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  const target = race[0].status === "fulfilled" ? ref : ref2;
  const pay = {
    key: randomUUID(),
    reference: "TEST1",
    method: "Cash",
    date: day,
    target,
    amount: "200.12",
    refund: false,
  };
  await api.recordPayment(ctx(pay));
  await api.recordPayment(ctx(pay));
  await assert.rejects(api.recordPayment(ctx({ ...pay, amount: "20" })));
  await assert.rejects(api.recordPayment(ctx({ ...pay, key: randomUUID() })));
  await assert.rejects(
    api.recordPayment(
      ctx({ ...pay, reference: "TEST2", key: randomUUID(), amount: "900" }),
    ),
  );
  assert.equal(
    (await db.collection("enquiries").findOne({ "enquiry.reference": target }))
      .admin.received,
    200.12,
  );
  console.log(
    "OTP single use, enquiry dedupe, inventory approval, confirmation race, payment replay and balance OK",
  );
  const cancelled = ref === target ? ref2 : ref;
  await api.update(
    ctx({
      reference: cancelled,
      revision: 0,
      status: "Cancelled",
      note: "test",
    }),
  );
  await assert.rejects(
    api.privacy(
      ctx({
        operation: "delete",
        target: cancelled,
        reviewed: true,
        confirm: cancelled,
      }),
    ),
  );
  await assert.rejects(
    api.privacy(
      ctx({ operation: "delete", target, reviewed: true, confirm: target }),
    ),
  );
  const profiles = await api.customers(ctx({}));
  assert(profiles.rows[0].visits.every((v) => v.protected));
  const marker = "ownerNotifications." + hash(owner);
  await db
    .collection("enquiries")
    .updateOne(
      { "enquiry.reference": ref },
      { $set: { [marker]: { at: new Date(), state: "unconfirmed" } } },
    );
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return Response.json({ id: randomUUID() });
  };
  assert.equal((await api.acknowledgeEnquiry(store, saved)).status, "queued");
  await api.acknowledgeEnquiry(store, { ...saved, fresh: false });
  assert.equal(calls, 1);
  calls = 0;
  const retry = () =>
    api.inbox(ctx({ action: "retry", recipient: owner, reference: ref }));
  const retried = await Promise.allSettled([retry(), retry()]);
  assert.equal(retried.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(calls, 1);
  console.log("notification retry serialization OK");
};
run()
  .catch((e) => {
    console.log(
      e.name,
      e.code,
      e.stack
        .split("\n")
        .filter((l) => l.includes("at "))
        .slice(0, 3),
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await c.close();
    try {
      if (api) await (await api.bookingDatabase()).db.client.close();
    } finally {
      child.kill();
    }
  });
