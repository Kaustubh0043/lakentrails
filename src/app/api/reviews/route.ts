import { requestJson } from "@/lib/requestJson";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Review from "@/models/Review";
import { reviewsAvailable } from "@/lib/bookingEnvironment";

const unavailable = () => NextResponse.json(
  { error: "Reviews are temporarily unavailable." },
  { status: 503, headers: { "Cache-Control": "no-store" } }
);

export async function GET() {
  if (!reviewsAvailable()) return unavailable();
  try {
    await connectToDatabase();
    // Fetch only reviews that have been approved by the admin, newest first
    const reviews = await Review.find({ isApproved: true })
      .select("name role text rating createdAt")
      .sort({ createdAt: -1 })
      .limit(50);
    return NextResponse.json(reviews, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

// Best-effort per-instance throttle. Enforce a shared edge limit before launch.
const attempts = new Map<string, { count: number; until: number }>();

export async function POST(req: Request) {
  if (!reviewsAvailable()) return unavailable();
  const now = Date.now();
  const ip = process.env.VERCEL === "1" ? req.headers.get("x-vercel-forwarded-for") || "unknown" : "local";
  for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
  const entry = attempts.get(ip) ?? { count: 0, until: now + 600000 };
  if (entry.count >= 5 || (!attempts.has(ip) && attempts.size >= 5000))
    return NextResponse.json({ error: "Please wait ten minutes before trying again." }, { status: 429 });
  attempts.set(ip, { ...entry, count: entry.count + 1 });
  const data = await requestJson(req, 12288);
  const { name, role, text, rating } = (data ?? {}) as Record<string, unknown>;
  if (typeof name !== "string" || !name.trim() || name.length > 100 ||
      (role !== undefined && (typeof role !== "string" || role.length > 80)) ||
      typeof text !== "string" || !text.trim() || text.length > 2000 ||
      typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Include your name, review and a rating from 1 to 5." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    await Review.create({ name: name.trim(), role: (typeof role === "string" && role.trim()) || "Resort Guest",
      text: text.trim(), rating, isApproved: false });
    return NextResponse.json({ submitted: true, message: "Review submitted for approval" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
