import "server-only";
import type { mongo } from "mongoose";
import type { Principal } from "./permissions";
import { bookingDatabase } from "../bookingStore";

export type Data = Record<string, unknown>;
export type Context = { db: mongo.Db; user: Principal; data: Data };
export class Invalid extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}
export function ensure(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new Invalid(message, status);
}
export function field(value: unknown, max = 100, required = true) {
  ensure(typeof value === "string" && value.length <= max && (!required || value.trim()), "Check required fields and lengths.");
  return value.trim();
}
export function day(input: unknown) {
  const value = field(input, 10);
  ensure(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0,10) === value, "Choose a valid date.");
  return value;
}
export function range(d: Data) {
  const start = day(d.start), end = day(d.end);
  ensure(end >= start && Date.parse(end) - Date.parse(start) <= 365 * 86400000, "Select up to 366 days.");
  return { start, end, dates: { $gte: new Date(start + "T00:00:00+05:30"), $lt: new Date(Date.parse(end+"T00:00:00+05:30")+86400000) } };
}
export function audit(db: mongo.Db, user: Principal, action: string, target: string, session?: mongo.ClientSession) {
  return db.collection("adminAudit").insertOne({ at:new Date(), actor:user.email, role:user.role, action, target }, { session });
}
export async function transaction<T>(work: (session: mongo.ClientSession) => Promise<T>) {
  const { db } = await bookingDatabase();
  return db.client.withSession(session => session.withTransaction(() => work(session)));
}
export function collection(db: mongo.Db, name: string) {
  return db.collection<{_id:string} & mongo.Document>(name);
}
