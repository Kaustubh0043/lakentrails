import type { Booking, quote } from "./booking";

export const statuses = ["New", "Contacted", "Pending", "Confirmed", "Cancelled"] as const;
export type Status = typeof statuses[number];
export type Entry = {
  reference: string; acceptedAt: string; channel: string;
  booking: Pick<Booking, "name" | "email" | "phone" | "checkIn" | "checkOut" | "notes" | "guests">;
  pricing: ReturnType<typeof quote>;
  status: Status; revision: number;
  history: { at: string; actor: string; from: Status; to: Status; note: string; acknowledged?: string[] }[];
};
export type Result = { inventoryReady:boolean; rows: Entry[]; count: number; stats: Record<Status | "Total", number> };
export const pageSize = 10;
