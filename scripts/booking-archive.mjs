// Synthetic loopback drill only. No Atlas credentials, scheduled tasks or production archives.
import { MongoClient } from "mongodb";
import { spawn } from "node:child_process";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { createServer } from "node:net";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";

const dbName = "lakentrails_bookings",
  bin = "C:/Program Files/MongoDB/Tools/100/bin";
const magic = Buffer.from("LNTBK01\n");
const opts = { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] };
const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");
const log = (dir, action) =>
  fs.appendFileSync(
    path.join(dir, "backup.log"),
    new Date().toISOString() + " " + action + "\n",
  );
const exit = async (child) => {
  const [code] = await once(child, "close");
  assert.equal(code, 0);
};
function configPipe(uri) {
  const name = "\\\\.\\pipe\\lnt-" + randomUUID();
  const server = createServer((s) => {
    s.on("error", () => {});
    s.end(JSON.stringify({ uri }));
    server.close();
  });
  server.listen(name);
  return { name, server };
}
async function inventory(db) {
  const list = await db.listCollections({ type: "collection" }).toArray();
  const rows = [];
  for (const { name } of list.sort((a, b) => a.name.localeCompare(b.name))) {
    if (name.startsWith("system.")) continue;
    const c = db.collection(name);
    const keys = (await c.indexes())
      .map(
        ({
          name,
          key,
          unique,
          sparse,
          expireAfterSeconds,
          partialFilterExpression,
        }) =>
          JSON.stringify({
            name,
            key,
            unique,
            sparse,
            expireAfterSeconds,
            partialFilterExpression,
          }),
      )
      .sort();
    rows.push({ name, keys, count: await c.countDocuments() });
  }
  assert(rows.some((r) => r.name === "enquiries"));
  return rows;
}
function unpack(file, key) {
  const data = fs.readFileSync(file);
  assert(data.subarray(0, 8).equals(magic));
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(8, 20));
  cipher.setAAD(magic);
  cipher.setAuthTag(data.subarray(-16));
  const clear = Buffer.concat([
    cipher.update(data.subarray(20, -16)),
    cipher.final(),
  ]);
  const length = clear.readUInt32BE();
  const manifest = JSON.parse(clear.subarray(4, 4 + length));
  assert.equal(manifest.database, dbName);
  const archive = clear.subarray(4 + length);
  assert(archive.length > 20 && archive.readUInt16BE() === 0x1f8b);
  return { manifest, archive };
}
async function backup(uri, key, dir, fixture) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 12000,
    maxPoolSize: 2,
  });
  const started = Date.now();
  const file = path.join(
    dir,
    "bookings-" + stamp() + "-" + randomBytes(6).toString("hex") + ".lnt",
  );
  const part = file + ".partial";
  try {
    const db = client.db(dbName);
    assert(fixture && /^mongodb:\/\/127\.0\.0\.1:\d+\//.test(uri));
    const rows = await inventory(db);
    const meta = Buffer.from(
      JSON.stringify({ database: dbName, started, rows, fixture }),
    );
    const size = Buffer.alloc(4);
    size.writeUInt32BE(meta.length);
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(magic);
    fs.writeFileSync(
      part,
      Buffer.concat([magic, iv, cipher.update(size), cipher.update(meta)]),
      { flag: "wx" },
    );
    const { name, server } = configPipe(uri);
    try {
      await once(server, "listening");
      const tool = spawn(
        path.join(bin, "mongodump.exe"),
        [
          "--config=" + name,
          "--db=" + dbName,
          "--archive",
          "--gzip",
          "--numParallelCollections=1",
        ],
        { ...opts, timeout: 3600000 },
      );
      tool.stdin.end();
      await Promise.all([
        exit(tool),
        pipeline(
          tool.stdout,
          cipher,
          fs.createWriteStream(part, { flags: "a" }),
        ),
      ]);
      fs.appendFileSync(part, cipher.getAuthTag(), { flush: true });
    } finally {
      server.close();
    }
    assert.deepEqual(unpack(part, key).manifest.rows, rows);
    assert.deepEqual(await inventory(db), rows);
    fs.renameSync(part, file);
    log(dir, "authenticated archive verified " + path.basename(file));
    return file;
  } finally {
    await client.close();
    if (fs.existsSync(part)) fs.unlinkSync(part);
  }
}
async function local(root, binary, work) {
  const folder = fs.mkdtempSync(path.join(root, "drill-"));
  const listener = createServer();
  listener.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  listener.close();
  await once(listener, "close");
  const uri = "mongodb://127.0.0.1:" + port + "/?directConnection=true";
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 16000 });
  const child = spawn(
    binary,
    [
      "--bind_ip",
      "127.0.0.1",
      "--port",
      String(port),
      "--dbpath",
      folder,
      "--setParameter",
      "ttlMonitorEnabled=false",
      "--setParameter",
      "ttlMonitorSleepSecs=1",
      "--setParameter",
      "diagnosticDataCollectionEnabled=false",
    ],
    { windowsHide: true, stdio: "ignore" },
  );
  const ended = once(child, "close");
  try {
    await client.connect();
    const admin = client.db("admin");
    const parsed = (await admin.command({ getCmdLineOpts: 1 })).parsed;
    assert.equal(path.resolve(parsed.storage.dbPath), path.resolve(folder));
    assert.equal((await admin.command({ serverStatus: 1 })).pid, child.pid);
    assert.equal(parsed.net.bindIp, "127.0.0.1");
    const db = client.db(dbName);
    assert.equal((await db.listCollections().toArray()).length, 0);
    await work(db, uri, admin, port);
  } finally {
    await client.close();
    child.kill();
    await ended;
    assert.equal(path.dirname(fs.realpathSync(folder)), fs.realpathSync(root));
    assert(/^drill-[\w-]+$/.test(path.basename(folder)));
    fs.rmSync(folder, { recursive: true, maxRetries: 5, retryDelay: 300 });
  }
}
async function restore(file, key, root, binary, fixture) {
  const { manifest, archive } = unpack(file, key);
  assert.equal(manifest.fixture, fixture);
  try {
    await local(root, binary, async (db, uri, admin, port) => {
      const tool = spawn(
        path.join(bin, "mongorestore.exe"),
        [
          "--host=127.0.0.1",
          "--port=" + port,
          "--archive",
          "--gzip",
          "--nsInclude=" + dbName + ".*",
          "--stopOnError",
          "--numParallelCollections=1",
        ],
        { ...opts, timeout: 3600000 },
      );
      tool.stdout.resume();
      await Promise.all([
        exit(tool),
        pipeline(Readable.from([archive]), tool.stdin),
      ]);
      assert.deepEqual(await inventory(db), manifest.rows);
      const enquiries = db.collection("enquiries");
      const indexes = await enquiries.indexes();
      assert(indexes.some((i) => i.unique && i.key.fingerprint === 1));
      assert(
        indexes.some(
          (i) => i.expireAfterSeconds === 0 && i.key.expiresAt === 1,
        ),
      );
      const receipts = new Set();
      for await (const row of enquiries.find(
        { "enquiry.reference": { $exists: true } },
        { projection: { admin: 1, "enquiry.reference": 1 } },
      )) {
        const a = row.admin ?? {};
        let amount = 0;
        for (const p of a.payments ?? []) {
          assert(!receipts.has(p.reference));
          receipts.add(p.reference);
          assert(
            await db
              .collection("paymentReceipts")
              .findOne({
                _id: p.reference,
                target: row.enquiry.reference,
                key: p.key,
              }),
          );
          amount += Math.round(p.amount * 100);
        }
        assert(
          Number.isSafeInteger(amount) &&
            amount >= 0 &&
            amount === Math.round((a.received ?? 0) * 100),
        );
        if (a.status === "Confirmed")
          assert(amount <= Math.round(a.value * 100));
        if (a.status === "Cancelled") assert.equal(amount, 0);
      }
      assert.equal(
        receipts.size,
        await db.collection("paymentReceipts").countDocuments(),
      );
      await db.collection("adminSessions").deleteMany({});
      await enquiries.deleteMany({ enquiry: { $exists: false } });
      await enquiries.updateMany(
        {},
        { $unset: { verifiedAt: "", digest: "", nonce: "", attempts: "" } },
      );
      assert.equal(await db.collection("adminSessions").countDocuments(), 0);
      assert.equal(
        await enquiries.countDocuments({
          $or: [
            { verifiedAt: { $exists: true } },
            { digest: { $exists: true } },
          ],
        }),
        0,
      );
      const cutoff = new Date();
      for (const name of ["siteEvents", "siteTotals"]) {
        if (!manifest.rows.some((r) => r.name === name)) continue;
        const c = db.collection(name);
        assert(
          (await c.indexes()).some(
            (i) => i.key.expiresAt === 1 && i.expireAfterSeconds === 0,
          ),
        );
        const expired = await c.countDocuments({ expiresAt: { $lte: cutoff } });
        if (fixture) {
          assert.equal(expired, 1);
          assert.equal(
            await c.countDocuments({ expiresAt: { $gt: cutoff } }),
            1,
          );
        }
      }
      await admin.command({ setParameter: 1, ttlMonitorEnabled: true });
      for (const name of ["siteEvents", "siteTotals"]) {
        const c = db.collection(name);
        for (
          let i = 0;
          i < 40 && (await c.countDocuments({ expiresAt: { $lte: cutoff } }));
          i++
        )
          await sleep(300);
        assert.equal(
          await c.countDocuments({ expiresAt: { $lte: cutoff } }),
          0,
        );
      }
    });
  } finally {
    archive.fill(0);
  }
}
async function drill(root, binary) {
  const key = randomBytes(32);
  let file;
  await local(root, binary, async (db, uri) => {
    const expired = new Date(0),
      later = new Date(Date.now() + 86400000);
    for (const name of [
      "enquiries",
      "adminSessions",
      "siteEvents",
      "siteTotals",
      "limits",
    ])
      await db
        .collection(name)
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    const c = db.collection("enquiries");
    await c.createIndex({ fingerprint: 1 }, { unique: true, sparse: true });
    await c.insertMany([
      { _id: "session", digest: "dummy", expiresAt: later },
      {
        _id: "stay",
        fingerprint: "dummy",
        verifiedAt: new Date(),
        enquiry: { reference: "test" },
        admin: {
          status: "Confirmed",
          value: 1000,
          received: 200.25,
          payments: [{ reference: "receipt", amount: 200.25, key: "example" }],
        },
      },
    ]);
    await db
      .collection("paymentReceipts")
      .insertOne({ _id: "receipt", target: "test", key: "example" });
    await db.collection("adminSessions").insertOne({ expiresAt: later });
    for (const name of ["siteEvents", "siteTotals"])
      await db
        .collection(name)
        .insertMany([{ expiresAt: expired }, { expiresAt: later }]);
    file = await backup(uri, key, root, true);
  });
  const tampered = file + ".damaged";
  const bytes = fs.readFileSync(file);
  bytes[22] ^= 1;
  fs.writeFileSync(tampered, bytes);
  assert.throws(() => unpack(tampered, key));
  fs.unlinkSync(tampered);
  await restore(file, key, root, binary, true);
  fs.unlinkSync(file);
  console.log(
    "PASS isolated dump, AES-GCM, tamper rejection, restore, counts, indexes, ledger, session/OTP invalidation and TTL cleanup",
  );
}
async function main() {
  const [action, dir, binary] = process.argv.slice(2);
  assert(path.isAbsolute(dir) && fs.statSync(dir).isDirectory());
  assert.equal(action, "drill");
  await drill(dir, binary);
}
main().catch((error) => {
  console.error(
    "Backup operation failed safely",
    error.name,
    error.code ?? "",
    error.stack?.match(/booking-archive\.mjs:\d+/)?.[0] ?? "",
  );
  process.exitCode = 1;
});
