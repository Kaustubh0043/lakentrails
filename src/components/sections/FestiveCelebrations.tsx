"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Maximize2,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react";
import {
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
  getCelebrationWhatsAppUrl,
  type CelebrationEvent,
  type CelebrationStatus,
} from "@/lib/celebrations";
import { useCelebrationClock } from "@/hooks/useCelebrationClock";
import CountdownTimer from "@/components/celebrations/CountdownTimer";
import PosterPreview from "@/components/celebrations/PosterPreview";

interface FestiveCelebrationsProps {
  onOpenEvent: (eventId: CelebrationEvent["id"]) => void;
}

const SNOWFLAKES = [
  { left: "7%", delay: "0s", duration: "11s", size: 2.5, opacity: 0.55 },
  { left: "18%", delay: "3s", duration: "14s", size: 2, opacity: 0.4 },
  { left: "29%", delay: "6s", duration: "12s", size: 3, opacity: 0.5 },
  { left: "41%", delay: "2s", duration: "16s", size: 2, opacity: 0.35 },
  { left: "54%", delay: "8s", duration: "13s", size: 2.5, opacity: 0.5 },
  { left: "66%", delay: "4s", duration: "15s", size: 2, opacity: 0.4 },
  { left: "78%", delay: "7s", duration: "10s", size: 3, opacity: 0.45 },
  { left: "89%", delay: "1s", duration: "14s", size: 2, opacity: 0.5 },
] as const;

const SPARKLES = [
  { left: "10%", top: "16%", delay: "0s", duration: "4.5s", size: 3 },
  { left: "23%", top: "34%", delay: "1.2s", duration: "5.5s", size: 2 },
  { left: "38%", top: "12%", delay: "2.4s", duration: "4s", size: 2.5 },
  { left: "58%", top: "26%", delay: "0.8s", duration: "6s", size: 2 },
  { left: "72%", top: "10%", delay: "3.1s", duration: "5s", size: 3 },
  { left: "86%", top: "30%", delay: "1.8s", duration: "4.2s", size: 2 },
] as const;

function CelebrationParticles({ theme }: { theme: CelebrationEvent["theme"] }) {
  if (theme === "christmas") {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
        aria-hidden="true"
      >
        {SNOWFLAKES.map((flake, index) => (
          <span
            key={index}
            className="festive-snow-particle"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
      aria-hidden="true"
    >
      {SPARKLES.map((sparkle, index) => (
        <span
          key={index}
          className="festive-sparkle-particle"
          style={{
            left: sparkle.left,
            top: sparkle.top,
            width: `${sparkle.size}px`,
            height: `${sparkle.size}px`,
            animationDelay: sparkle.delay,
            animationDuration: sparkle.duration,
          }}
        />
      ))}
    </div>
  );
}

function PriceValue({
  value,
  accent = false,
}: {
  value: string;
  accent?: boolean;
}) {
  const match = value.match(/^(.*?)\s+per\s+(.*)$/i);

  return (
    <span
      className={`block font-festive-display font-bold leading-tight ${
        accent ? "text-[#F8E7BD]" : "text-[#FFF5E6]"
      }`}
    >
      {match ? (
        <>
          <span className="text-[26px] tracking-tight sm:text-[30px]">
            {match[1]}
          </span>
          <span className="ml-1.5 font-festive-sans text-[12px] font-semibold text-[#FFF5E6]/60">
            per {match[2]}
          </span>
        </>
      ) : (
        <span className="text-[24px] tracking-tight sm:text-[28px]">
          {value}
        </span>
      )}
    </span>
  );
}

function CelebrationCard({
  event,
  status,
  index,
  onOpenEvent,
  onPreviewPoster,
}: {
  event: CelebrationEvent;
  status: CelebrationStatus;
  index: number;
  onOpenEvent: FestiveCelebrationsProps["onOpenEvent"];
  onPreviewPoster: (
    event: CelebrationEvent,
    trigger: HTMLButtonElement
  ) => void;
}) {
  const isChristmas = event.theme === "christmas";
  const themeClass = isChristmas
    ? "festive-theme-christmas"
    : "festive-theme-new-year";

  return (
    <motion.article
      className={`festive-scope ${themeClass} group relative flex h-full flex-col overflow-hidden rounded-[28px] border shadow-[0_30px_90px_rgba(0,0,0,0.4)] transition-[border-color,transform] duration-500 hover:-translate-y-1 ${
        isChristmas
          ? "festive-card-christmas border-[#D4AF37]/25 hover:border-[#D4AF37]/55"
          : "festive-card-new-year border-[#D4AF37]/25 hover:border-[#D4AF37]/60"
      }`}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.75, delay: index * 0.12 }}
      aria-labelledby={`festive-${event.id}-title`}
    >
      <CelebrationParticles theme={event.theme} />

      {/* Poster */}
      <div className="relative z-[3] px-3.5 pt-3.5 sm:px-4 sm:pt-4">
        <button
          type="button"
          onClick={(clickEvent) =>
            onPreviewPoster(event, clickEvent.currentTarget)
          }
          className="group/poster relative block w-full overflow-hidden rounded-[20px] border border-[#D4AF37]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label={`View full poster for ${event.title}`}
        >
          <span
            className={`relative block h-[300px] w-full p-2 sm:h-[360px] lg:h-[400px] ${
              isChristmas ? "bg-[#0a1a13]" : "bg-[#060d1b]"
            }`}
          >
            <Image
              src={event.poster.src}
              alt={event.poster.alt}
              width={event.poster.width}
              height={event.poster.height}
              loading="lazy"
              sizes="(min-width: 1024px) 560px, (min-width: 640px) 90vw, 100vw"
              unoptimized
              className="h-full w-full object-contain"
            />
          </span>

          {/* Date badge */}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#04100c]/80 px-3 py-1.5 font-festive-sans text-[11px] font-semibold text-[#F8E7BD] backdrop-blur-sm sm:text-[12px]">
            <CalendarDays className="h-3.5 w-3.5" />
            {event.dateLabel}
          </span>

          {/* Full poster affordance */}
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1.5 font-festive-sans text-[11px] font-semibold text-white/90 backdrop-blur-sm transition-colors group-hover/poster:border-[#D4AF37]/60 group-hover/poster:text-[#F8E7BD]">
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">Full poster</span>
          </span>

          {status === "live" && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-emerald-600/85 px-3 py-1.5 font-festive-sans text-[11px] font-semibold text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-200" />
              Live now
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="relative z-[3] flex flex-1 flex-col px-5 pb-6 pt-5 sm:px-6 sm:pb-7 sm:pt-6">
        <span className="font-festive-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
          {isChristmas ? "Festive Season 2026" : "New Year's Eve 2026"}
        </span>

        <h3
          id={`festive-${event.id}-title`}
          className="mt-2 font-festive-display text-[clamp(26px,2.4vw,34px)] font-extrabold leading-[1.1] text-[#FFF5E6]"
        >
          {event.title}
        </h3>
        <p className="mt-2 font-festive-sans text-[15px] font-medium leading-relaxed text-[#F8E7BD]/90 sm:text-[16px]">
          {event.subtitle}
        </p>

        <ul className="mt-4 grid gap-2.5">
          {event.highlights.map((highlight) => (
            <li
              key={highlight}
              className="flex items-start gap-2.5 font-festive-sans text-[14px] leading-snug text-[#FFF5E6]/85 sm:text-[15px]"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10">
                <Check className="h-2.5 w-2.5 text-[#D4AF37]" />
              </span>
              {highlight}
            </li>
          ))}
        </ul>

        {/* Pricing */}
        <div
          className={`mt-5 rounded-2xl px-4 py-4 ${
            isChristmas ? "festive-panel" : "festive-panel festive-panel-new-year"
          }`}
        >
          {event.pricing ? (
            <div className="grid gap-3 sm:grid-cols-[1.15fr_1fr] sm:gap-4">
              {event.pricing.map((line, lineIndex) => (
                <div key={line.label}>
                  <span className="block font-festive-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFF5E6]/55">
                    {line.label}
                  </span>
                  <PriceValue value={line.value} accent={lineIndex > 0} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="block font-festive-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFF5E6]/55">
                  Pricing
                </span>
                <span className="mt-1 block font-festive-display text-[24px] font-extrabold leading-tight tracking-tight text-[#FFF5E6] sm:text-[27px]">
                  {event.pricingNote ?? "Contact for pricing"}
                </span>
              </div>
              <Sparkles className="h-5 w-5 shrink-0 text-[#D4AF37]/70" />
            </div>
          )}
        </div>

        {/* Countdown */}
        <div className="mt-5">
          <span className="mb-2 block font-festive-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]/90">
            {status === "live" ? "Happening now" : "Countdown to check-in"}
          </span>
          <CountdownTimer
            targetIso={event.countdownTargetIso}
            liveLabel={event.liveLabel}
            label={event.title}
          />
        </div>

        <div className="mt-auto pt-6">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onOpenEvent(event.id)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D4AF37]/55 bg-[#D4AF37]/12 px-4 py-3 font-festive-sans text-[13px] font-bold text-[#F8E7BD] transition-colors duration-300 hover:bg-[#D4AF37]/22 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              View Details
            </button>
            <a
              href={getCelebrationWhatsAppUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 font-festive-sans text-[13px] font-bold text-white transition-colors hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <MessageCircle className="h-4 w-4" />
              Book on WhatsApp
            </a>
          </div>

          <button
            type="button"
            onClick={(clickEvent) =>
              onPreviewPoster(event, clickEvent.currentTarget)
            }
            className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 font-festive-sans text-[12px] font-semibold text-[#FFF5E6]/65 transition-colors hover:text-[#D4AF37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            View full poster
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          <a
            href={BOOKING_PHONE_TEL}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 font-festive-sans text-[12px] font-medium text-[#FFF5E6]/55 transition-colors hover:text-[#D4AF37]"
          >
            <Phone className="h-3.5 w-3.5" />
            Or call {BOOKING_PHONE_DISPLAY}
          </a>
        </div>
      </div>
    </motion.article>
  );
}

export default function FestiveCelebrations({
  onOpenEvent,
}: FestiveCelebrationsProps) {
  const { visibleEvents } = useCelebrationClock(30_000);
  const [previewEvent, setPreviewEvent] = useState<CelebrationEvent | null>(
    null
  );
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);

  if (visibleEvents.length === 0) return null;

  const openPosterPreview = (
    event: CelebrationEvent,
    trigger: HTMLButtonElement
  ) => {
    previewTriggerRef.current = trigger;
    setPreviewEvent(event);
  };

  return (
    <section
      id="celebrations"
      className="festive-section relative w-full overflow-hidden border-y border-[#D4AF37]/10 py-20 md:py-28"
    >
      {/* Localised seasonal ambience */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-24 top-[18%] h-[420px] w-[420px] rounded-full bg-[#8B1E2D]/18 blur-[140px]" />
        <div className="absolute -right-20 bottom-[12%] h-[440px] w-[440px] rounded-full bg-[#172B49]/40 blur-[150px]" />
        <div className="absolute left-1/2 top-0 h-[280px] w-[520px] -translate-x-1/2 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6 md:px-12">
        <div className="mx-auto mb-12 max-w-3xl text-center md:mb-16">
          <span className="festive-eyebrow mb-3 block font-festive-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
            Exclusive Festive Experiences
          </span>
          <h2 className="font-festive-display text-[clamp(34px,4.4vw,56px)] font-extrabold leading-[1.05] text-white">
            Celebrate Under the{" "}
            <span className="festive-heading-accent text-[#D4AF37]">Stars</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl font-festive-sans text-[15px] leading-relaxed text-sand/80 sm:text-[17px]">
            Two unforgettable celebrations. One extraordinary escape into
            nature.
          </p>
        </div>

        <div
          className={`mx-auto grid gap-6 lg:gap-8 ${
            visibleEvents.length > 1
              ? "max-w-6xl items-stretch lg:grid-cols-2"
              : "max-w-xl"
          }`}
        >
          {visibleEvents.map(({ event, status }, index) => (
            <CelebrationCard
              key={event.id}
              event={event}
              status={status}
              index={index}
              onOpenEvent={onOpenEvent}
              onPreviewPoster={openPosterPreview}
            />
          ))}
        </div>

        <p className="mx-auto mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center font-festive-sans text-[13px] font-medium text-sand/60">
          <span>Bookings &amp; enquiries</span>
          <a
            href={BOOKING_PHONE_TEL}
            className="festive-phone-link font-semibold text-[#D4AF37] transition-colors hover:text-white"
          >
            {BOOKING_PHONE_DISPLAY}
          </a>
          <span className="hidden sm:inline">·</span>
          <span>Adoshi Dam, Khopoli</span>
        </p>
      </div>

      {previewEvent && (
        <PosterPreview
          open
          poster={previewEvent.poster}
          onClose={() => {
            setPreviewEvent(null);
            previewTriggerRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}
