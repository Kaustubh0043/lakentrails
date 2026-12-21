"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import TrailMateMessage from "./TrailMateMessage";
import { measure } from "@/lib/management/metrics";
import styles from "./ConciergePanel.module.css";
import TrailMateLogo from "./TrailMateLogo";
import { Loader2, MessageCircle, Phone, Send, X } from "lucide-react";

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
    "Hey! I'm TrailMate, your personal Lake N Trails stay assistant. Ask me about our stays, activities, events, packages or anything else about your visit.",
};

export default function ConciergePanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const followReplies = useRef(true);
  const latestRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (!viewport || !panel) return;
    // iOS can pan the visual viewport as well as resize it for the keyboard.
    const sync = () => {
      panel.style.setProperty("--visible-height", `${viewport.height}px`);
      panel.style.setProperty("--visible-top", `${viewport.offsetTop}px`);
    };
    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    return () => {
      viewport.removeEventListener("resize", sync);
      viewport.removeEventListener("scroll", sync);
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      abortRef.current?.abort();
    };
  }, []);

  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !followReplies.current || messages.length === 1) return;
    const latest = latestRef.current;
    const isReply = messages[messages.length - 1].role === "assistant";
    // Reveal the start of long replies instead of jumping past their first lines.
    if (isReply && latest && latest.offsetHeight > scroller.clientHeight - 32) {
      scroller.scrollTop += latest.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 12;
    } else {
      scroller.scrollTop = scroller.scrollHeight;
    }
  }, [messages, loading, error]);

  const send = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text.slice(0, 800) },
    ];
    followReplies.current = true;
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
          messages: nextMessages.slice(1).slice(-8).map(({ role, content }) => ({
            role,
            content: content.slice(0, 800),
          })),
        }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as
        | { reply?: string; error?: string }
        | null;

      if (response.status === 503) {
        setError("TrailMate is temporarily unavailable. Please try again or contact our team by WhatsApp or phone.");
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

      measure("trailmate");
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
      if (followReplies.current && window.matchMedia("(pointer: fine)").matches) {
        requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
      }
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
      ref={panelRef}
      role="dialog"
      aria-label="TrailMate chat"
      className={`${styles.panel} concierge-panel dark-force flex h-[42rem] w-[min(660px,calc(100vw-4rem))] flex-col overflow-hidden rounded-2xl text-left`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="block size-11 shrink-0">
            <TrailMateLogo />
          </span>
          <div>
            <p className="font-festive-display text-base font-bold leading-tight text-[#F8E7BD]">
              TrailMate
            </p>
            <p className="mt-0.5 font-festive-sans text-[12px] font-medium opacity-65">
              Your personal stay assistant
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label="Close TrailMate"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={scrollRef}
        role="log"
        aria-label="Conversation with TrailMate"
        onScroll={({ currentTarget: log }) => {
          followReplies.current = log.scrollHeight - log.clientHeight - log.scrollTop < 40;
        }}
        data-lenis-prevent
        className="min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
      >
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            ref={index === messages.length - 1 ? latestRef : null}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`${styles.bubble} rounded-2xl font-festive-sans ${
                message.role === "user"
                  ? "max-w-[85%] whitespace-pre-wrap rounded-br-sm bg-[#235441] text-white"
                  : "max-w-full rounded-bl-sm border border-white/10 bg-white/[0.07] sm:max-w-[95%]"
              }`}
            >
              {message.role === "assistant" ? (
                <TrailMateMessage text={message.content} />
              ) : message.content}
            </div>
          </div>
        ))}

        {loading && (
          <div role="status" className={styles.typing}>
            <span className="sr-only">TrailMate is typing…</span>
            <i /><i /><i />
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-amber-300/25 bg-amber-400/10 px-3.5 py-2.5 font-festive-sans text-[12px] leading-relaxed text-amber-100">
            <TrailMateMessage text={error} />
          </div>
        )}

        {!loading && messages.length === 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void send(prompt)}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-festive-sans text-[12px] font-medium text-white/75 transition-colors hover:border-[#D4AF37]/50 hover:text-[#F8E7BD]"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-white/10 px-3 py-3">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            maxLength={800}
            disabled={loading}
            placeholder="Ask about your stay…"
            aria-label="Message TrailMate"
            className="max-h-24 min-h-[44px] min-w-0 flex-1 resize-none rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 font-festive-sans text-base text-white placeholder:text-white/40 focus:border-[#D4AF37]/60 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-sunset text-white transition-colors hover:bg-[#fd5e53] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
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
            className="inline-flex items-center gap-1.5 font-festive-sans text-[12px] font-semibold text-emerald-300 transition-colors hover:text-emerald-200"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp the team
          </a>
          <a
            href={PHONE_URL}
            className="inline-flex items-center gap-1.5 font-festive-sans text-[12px] font-semibold text-white/55 transition-colors hover:text-white"
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </a>
        </div>
        <p className="mt-2 font-festive-sans text-[11px] leading-snug text-white/75">
          Automated answers from verified resort information. Availability and
          final pricing are confirmed by our team. Recent messages go to Gemini. Avoid personal details.{" "}
          <a target="_blank" rel="noopener" href="/legal/privacy" className="underline">Privacy Policy</a> · <a target="_blank" rel="noopener" href="/legal/trailmate" className="underline">AI disclaimer</a>
        </p>
      </div>
    </div>
  );
}
