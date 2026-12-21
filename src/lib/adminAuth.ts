import { deployment, privateSetting } from "./bookingEnvironment";
import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { audit, collection } from "./management/base";
import { roles, type Principal } from "./management/permissions";
import { cookies } from "next/headers";
import { emailAddress } from "./booking";
import { bookingDatabase } from "./bookingStore";

const secure = process.env.NODE_ENV === "production";
const name = secure ? "__Host-lnt-admin" : "lnt-admin";
const lifetime = 8 * 3600;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
type Session = { _id: string; email: string; version: string; expiresAt: Date };

function account(email: string) {
  const entries = JSON.parse(privateSetting("ADMIN_ACCOUNTS_JSON") || "{}");
  const digest = entries?.[email];
  return typeof digest === "string" && /^[a-f0-9]{64}$/.test(digest) ? digest : null;
}

export function accounts(): string[] {
  return Object.keys(JSON.parse(privateSetting("ADMIN_ACCOUNTS_JSON") || "{}")).filter(id => emailAddress(id) === id && account(id));
}

export function bootstrapOwner(email: string) {
  return !!email && (privateSetting("ADMIN_OWNER_EMAILS") ?? "").split(",").map(emailAddress).includes(email);
}

// Only fixed diagnostic labels may reach hosted logs. Driver errors and JSON
// parser messages can contain credentials or fragments of account records.
export function reportAdminFailure(stage: string, error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  const reason = error instanceof SyntaxError ? "invalid-json"
    : code === 18 || code === 8000 ? "atlas-auth"
    : code === 13 ? "atlas-permissions"
    : code === 11000 ? "duplicate-key"
    : code === 85 || code === 86 ? "index-conflict"
    : error instanceof Error && error.name === "MongoServerSelectionError" ? "atlas-selection"
    : error instanceof Error && error.message === "Unverified test privileges" ? "unexpected-roles"
    : error instanceof Error && error.message === "Booking storage unavailable" ? "storage-config"
    : "unexpected";
  console.error("[admin]", stage, reason);
}

let checked = false;
export async function checkPreviewAdmin() {
  if (deployment() !== "preview" || checked) return;
  checked = true;
  try {
    // bookingDatabase checks connectionStatus and exact readWrite scope first.
    await bookingDatabase();
    console.info("[admin] preview-storage exact-role-ok");
    const ids = accounts();
    console.info("[admin] preview-accounts", !ids.length ? "missing-or-invalid" :
      ids.some(bootstrapOwner) ? "owner-configured" : "owner-unmatched");
  } catch (error) {
    reportAdminFailure("preview-check", error);
  }
}

export async function identity(email: string) {
  const digest = account(email);
  if (!digest) return null;
  const { db } = await bookingDatabase();
  const override = await collection(db, "adminAccess").findOne({ _id: email });
  const role = bootstrapOwner(email) ? "Owner" : (override?.role ?? "Administrator");
  if ((!bootstrapOwner(email) && override?.disabled) || !roles.includes(role)) return null;
  return { user: { email, role } as Principal, version: hash([digest, role, override?.revision ?? 0].join(":")) };
}

export async function sessions() {
  const { db } = await bookingDatabase();
  return db.collection<Session>("adminSessions");
}

export async function currentAdmin() {
  const token = (await cookies()).get(name)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await (await sessions()).findOne({ _id: hash(token), expiresAt: { $gt: new Date() } });
  if (!row) return null;
  const active = await identity(row.email);
  return active && row.version === active.version ? active.user : null;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(name)?.value;
  if (token) await (await sessions()).deleteOne({ _id: hash(token) });
  jar.set(name, "", { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: 0 });
}

export async function login(input: unknown, key: unknown, ip: string) {
  const email = emailAddress(input);
  const { limits } = await bookingDatabase();
  const window = Math.floor(Date.now() / 900000);
  async function allowed(scope: string, max: number) {
    const counter = await limits.findOneAndUpdate({ _id: hash("admin:" + scope + ":" + window) },
      { $inc: { hits: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * 900000) } },
      { upsert: true, returnDocument: "after" });
    return counter && counter.hits <= max;
  }
  if (!await allowed("ip:" + ip, 20) || !await allowed("account:" + email, 6)) return 429;
  const digest = account(email);
  const candidate = hash(typeof key === "string" ? key : "");
  const matches = timingSafeEqual(Buffer.from(candidate), Buffer.from(digest ?? "0".repeat(64)));
  if (!email || !digest || !matches || typeof key !== "string" || !/^[a-f0-9]{64}$/.test(key)) return 401;
  const active = await identity(email);
  if (!active) return 401;
  const collection = await sessions();
  await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await logout();
  const token = randomBytes(32).toString("hex");
  await audit((await bookingDatabase()).db, active.user, "login", "session");
  await collection.insertOne({ _id: hash(token), email, version: active.version, expiresAt: new Date(Date.now() + lifetime * 1000) });
  (await cookies()).set(name, token, { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: lifetime });
  return 200;
}
