"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Phone, Send, Sparkles, X } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const WHATSAPP_URL =
  "https://wa.me/917058434645?text=" +
  encodeURIComponent(
    "Hi Lake N Trails! I was chatting with the website concierge and would like to continue with your team."
  );
const PHONE_URL = "tel:+917058434645";

const QUICK_PROMPTS = [
  "What packages do you offer?",
  "Plan a celebration",
  "How do I reach the resort?",
  "Is the resort pet-friendly?",
] as const;

const WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm the Lake N Trails concierge. I can help with packages, celebrations, facilities and directions. For live availability or payment, our team on WhatsApp will confirm.",
};

export default function ConciergePanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }, [messages, loading, error]);

  const send = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading || unavailable) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text.slice(0, 800) },
    ];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-8),
        }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as
        | { reply?: string; error?: string }
        | null;

      if (response.status === 503) {
        setUnavailable(true);
        return;
      }

      if (!response.ok || !data?.reply) {
        if (response.status === 429) {
          setError(
            "You've reached the chat limit for now. Please message our team on WhatsApp and they will reply right away."
          );
        } else {
          setError(
            "The concierge is unavailable right now. Please message our team on WhatsApp and they will help you directly."
          );
        }
        return;
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: data.reply!.trim() },
      ]);
    } catch (fetchError) {
      if (fetchError instanceof DOMException && fetchError.name === "AbortError") {
        return;
      }
      setError(
        "The connection dropped. Please try again or message our team on WhatsApp."
      );
    } finally {
      setLoading(false);
      abortRef.current = null;
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  };

  return (
    <div
      id="concierge-panel"
      role="dialog"
      aria-label="AI concierge chat"
      className="concierge-panel dark-force flex w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl text-left"
      style={{ maxHeight: "calc(100vh - 9rem)" }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#F8E7BD]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="font-festive-display text-[13px] font-semibold leading-tight tracking-[0.1em] text-[#F8E7BD]">
              LAKE N TRAILS
            </p>
            <p className="mt-0.5 font-festive-sans text-[11px] font-medium opacity-65">
              AI concierge
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label="Close AI concierge"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={scrollRef}
        data-lenis-prevent
        className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
      >
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 font-festive-sans text-[13px] leading-relaxed ${
                message.role === "user"
                  ? "rounded-br-sm bg-sunset text-white"
                  : "rounded-bl-sm border border-white/10 bg-white/[0.07] text-white/90"
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.07] px-3.5 py-2.5 font-festive-sans text-[12px] text-white/70">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Thinking…
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-amber-300/25 bg-amber-400/10 px-3.5 py-2.5 font-festive-sans text-[12px] leading-relaxed text-amber-100">
            {error}
          </div>
        )}

        {unavailable && (
          <div className="rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-3.5 py-3 font-festive-sans text-[12px] leading-relaxed text-[#F8E7BD]">
            Live AI chat is being set up right now. Our team can still help you
            instantly on WhatsApp or by phone.
          </div>
        )}

        {!loading && !unavailable && messages.length === 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void send(prompt)}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-festive-sans text-[11px] font-medium text-white/75 transition-colors hover:border-[#D4AF37]/50 hover:text-[#F8E7BD]"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-white/10 px-3 py-3">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            maxLength={800}
            disabled={loading || unavailable}
            placeholder={
              unavailable ? "Chat is being set up" : "Ask about your stay…"
            }
            aria-label="Message the AI concierge"
            className="max-h-24 min-h-[42px] flex-1 resize-none rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 font-festive-sans text-[13px] text-white placeholder:text-white/40 focus:border-[#D4AF37]/60 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || unavailable || !input.trim()}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-sunset text-white transition-colors hover:bg-[#fd5e53] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>

        <div className="mt-2 flex items-center justify-between gap-2">
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-festive-sans text-[11px] font-semibold text-emerald-300 transition-colors hover:text-emerald-200"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp the team
          </a>
          <a
            href={PHONE_URL}
            className="inline-flex items-center gap-1.5 font-festive-sans text-[11px] font-semibold text-white/55 transition-colors hover:text-white"
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </a>
        </div>
        <p className="mt-2 font-festive-sans text-[10px] leading-snug text-white/35">
          AI answers from verified resort information. Availability and final
          pricing are confirmed by our team.
        </p>
      </div>
    </div>
  );
}
