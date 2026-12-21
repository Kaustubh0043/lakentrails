import { requestJson } from "@/lib/requestJson";
import { NextResponse } from "next/server";
import { CONCIERGE_SYSTEM_PROMPT } from "@/lib/conciergeKnowledge";

export const runtime = "nodejs";
export const maxDuration = 30;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

const MAX_MESSAGES = 10;
const MAX_MESSAGE_CHARS = 800;
const MAX_TOTAL_CHARS = 5000;
const RATE_LIMIT_MAX = 12;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

// Best-effort per-instance limiter. Serverless instances do not share this map,
// so it is a cost guard, not a security boundary.
const rateBuckets = new Map<string, number[]>();

function getClientKey(request: Request): string {
  if (process.env.VERCEL === "1") return request.headers.get("x-vercel-forwarded-for") || "unknown";
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  return ip || request.headers.get("x-real-ip") || "unknown";
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(key) ?? []).filter(
    (stamp) => now - stamp < RATE_LIMIT_WINDOW_MS
  );

  if (recent.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(key, recent);
    return true;
  }

  recent.push(now);
  rateBuckets.set(key, recent);

  if (rateBuckets.size > 500) {
    for (const [bucketKey, stamps] of rateBuckets) {
      if (!stamps.some((stamp) => now - stamp < RATE_LIMIT_WINDOW_MS)) {
        rateBuckets.delete(bucketKey);
      }
    }
  }

  return false;
}

function isValidMessages(value: unknown): value is ChatMessage[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) {
    return false;
  }

  let total = 0;
  for (const item of value) {
    if (
      typeof item !== "object" ||
      item === null ||
      (item as ChatMessage).role !== "user" &&
        (item as ChatMessage).role !== "assistant"
    ) {
      return false;
    }

    const content = (item as ChatMessage).content;
    if (
      typeof content !== "string" ||
      content.trim().length === 0 ||
      content.length > MAX_MESSAGE_CHARS
    ) {
      return false;
    }

    total += content.length;
  }

  return (
    total <= MAX_TOTAL_CHARS &&
    (value[value.length - 1] as ChatMessage).role === "user"
  );
}

function jsonError(
  status: number,
  error: string,
  extra: Record<string, unknown> = {}
) {
  return NextResponse.json({ error, ...extra }, { status });
}

export async function POST(request: Request) {
  const apiKey = process.env.VERCEL_ENV==="preview" ? process.env.TEST_GEMINI_API_KEY : process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return jsonError(503, "not_configured");
  }

  const clientKey = getClientKey(request);
  if (isRateLimited(clientKey)) {
    return jsonError(429, "rate_limited", { retryAfterSeconds: 600 });
  }

  const body = await requestJson(request, 24576);
  const messages = (body as { messages?: unknown })?.messages;
  if (!isValidMessages(messages)) {
    return jsonError(400, "invalid_request");
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: CONCIERGE_SYSTEM_PROMPT }],
        },
        contents,
        generationConfig: {
          temperature: 0.4,
          topP: 0.9,
          maxOutputTokens: 450,
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE",
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!upstream.ok) {
      if (upstream.status === 429) return jsonError(429, "rate_limited");
      if (upstream.status === 400) return jsonError(502, "upstream_error");
      return jsonError(502, "upstream_error");
    }

    const data = (await upstream.json()) as GeminiResponse;
    const reply = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!reply) {
      return jsonError(502, "empty_reply");
    }

    return NextResponse.json({ reply });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return jsonError(timedOut ? 504 : 502, timedOut ? "timeout" : "upstream_error");
  }
}
