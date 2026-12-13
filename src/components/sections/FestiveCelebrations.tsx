"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Cake,
  CalendarDays,
  Check,
  Clock,
  Film,
  Flame,
  Gamepad2,
  Maximize2,
  MessageCircle,
  Mic2,
  Music,
  Phone,
  Tent,
  Waves,
  type LucideIcon,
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

const HIGHLIGHT_ICONS: Array<{ match: RegExp; icon: LucideIcon }> = [
  { match: /dj|music|dance/i, icon: Music },
  { match: /karaoke/i, icon: Mic2 },
  { match: /cake/i, icon: Cake },
  { match: /tent|stay/i, icon: Tent },
  { match: /bonfire|fire/i, icon: Flame },
  { match: /countdown|midnight/i, icon: Clock },
  { match: /pool|swim/i, icon: Waves },
  { match: /movie|screening/i, icon: Film },
  { match: /game/i, icon: Gamepad2 },
];

function getHighlightIcon(highlight: string): LucideIcon {
  return (
    HIGHLIGHT_ICONS.find(({ match }) => match.test(highlight))?.icon ?? Check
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
      className={`festive-scope ${themeClass} group relative flex h-full flex-col overflow-hidden rounded-2xl border shadow-xl hover:shadow-2xl transition-[border-color,translate,box-shadow] duration-500 hover:-translate-y-1 ${
        isChristmas
          ? "festive-card-christmas hover:shadow-emerald-500/20 border-[#D4AF37]/25 hover:border-[#D4AF37]/55"
          : "festive-card-new-year hover:shadow-indigo-500/20 border-[#D4AF37]/25 hover:border-[#D4AF37]/60"
      }`}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.75, delay: index * 0.12 }}
      aria-labelledby={`festive-${event.id}-title`}
    >
      <CelebrationParticles theme={event.theme} />

      {/* Poster */}
      <div className="relative z-[3] ">
        <button
          type="button"
          onClick={(clickEvent) =>
            onPreviewPoster(event, clickEvent.currentTarget)
          }
          className="group/poster relative block w-full overflow-hidden cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label={`View full poster for ${event.title}`}
        >
          <span
            className={`relative block w-full pt-12 ${
              isChristmas ? "bg-[#0a1a13]" : "bg-[#060d1b]"
            }`}
          >
            <span aria-hidden="true" className="absolute inset-0 scale-110 bg-cover bg-center opacity-45 blur-xl" style={{ backgroundImage: `url(${event.poster.src})` }} />
            <Image
              src={event.poster.src}
              alt={event.poster.alt}
              width={event.poster.width}
              height={event.poster.height}
              loading="lazy"
              sizes="(min-width: 1024px) 560px, (min-width: 640px) 90vw, 100vw"
              unoptimized
              className="relative aspect-[10/11] h-auto w-full object-fill transition-[filter] duration-500 group-hover/poster:brightness-110"
            />
          </span>


          {/* Date badge */}
          <span className="absolute left-3 top-2 max-w-[calc(100%-4rem)] inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#04100c]/80 px-3 py-1.5 font-festive-sans text-[11px] font-semibold text-[#F8E7BD] backdrop-blur-sm sm:text-[12px]">
            <CalendarDays className="h-3.5 w-3.5" />
            {event.dateLabel.replace("December", "Dec").replace("January", "Jan")}
          </span>

          {/* Full poster affordance */}
          <span className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/90 backdrop-blur-sm transition-colors group-hover/poster:border-[#D4AF37]/60 group-hover/poster:text-[#F8E7BD]">
            <Maximize2 className="h-3.5 w-3.5" />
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
      <div className="relative z-[3] flex flex-1 flex-col p-4 sm:p-5">
        <span className="font-festive-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
          {isChristmas ? "Festive Season 2026" : "New Year's Eve 2026"}
        </span>

        <h3
          id={`festive-${event.id}-title`}
          className="mt-1 font-serif text-[clamp(1.8rem,7.5vw,2rem)] font-semibold leading-[1.08] tracking-tight text-balance text-[#FFF5E6]"
        >
          {event.title}
        </h3>
        <p className="mt-2 font-sans text-sm leading-relaxed text-[#FFF5E6]/80">
          {event.subtitle}
        </p>

        <div className="mt-4 mb-4 flex flex-wrap gap-1.5">
          {event.highlights.map((highlight) => {
            const Icon = getHighlightIcon(highlight);
            return (
              <span
                key={highlight}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/20 bg-white/5 px-2.5 py-1 font-sans text-xs font-medium text-[#FFF5E6]/90"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                {highlight}
              </span>
            );
          })}
        </div>

        {/* Pricing */}
        <div
          className="mt-auto flex min-h-20 items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-3 font-festive-sans sm:px-4"
        >
          {event.pricing ? event.pricing.map((line, index) => {
            const [amount, unit] = line.value.split(" per ");
            return (
              <div key={line.label} className="last:text-right">
                <span className="block text-[11px] font-semibold uppercase text-[#FFF5E6]/75">{line.label}</span>
                <span className={`font-bold tabular-nums ${index ? "text-xl" : "text-2xl text-[#F8E7BD]"}`}>
                  {amount}
                </span>
                {!index && unit && <span className="hidden text-xs text-[#FFF5E6]/75 sm:inline"> /{unit}</span>}
              </div>
            );
          }) : (
            <a href={BOOKING_PHONE_TEL} className="flex w-full items-center justify-between gap-2 text-[#F8E7BD] hover:underline">
              <span>
                <span className="block text-[11px] font-semibold uppercase text-[#FFF5E6]/75">Pricing</span>
                <span className="text-lg font-bold sm:text-xl">{event.pricingNote ?? "Contact for Pricing"}</span>
              </span>
              <Phone className="h-5 w-5 shrink-0 text-[#D4AF37]" />
            </a>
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

        <div className="pt-5">
          <div className="grid gap-2.5">
            <button
              type="button"
              onClick={() => onOpenEvent(event.id)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/55 bg-[#D4AF37]/12 px-4 py-3 font-festive-sans text-[13px] font-bold text-[#F8E7BD] transition-colors duration-300 hover:bg-[#D4AF37]/22 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              View Details
            </button>
            <a
              href={getCelebrationWhatsAppUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center order-first gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-festive-sans text-[13px] font-bold text-white transition-colors hover:bg-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <MessageCircle className="h-4 w-4" />
              Book on WhatsApp
            </a>
          </div>

          <a
            href={BOOKING_PHONE_TEL}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 font-festive-sans text-[12px] font-medium text-[#FFF5E6]/55 transition-colors hover:text-[#D4AF37]"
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
          <h2 className="font-serif text-[clamp(40px,5vw,64px)] font-semibold leading-[1.05] text-white">
            Celebrate Under the{" "}
            <span className="festive-heading-accent italic text-[#D4AF37]">Stars</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl font-festive-sans text-[15px] leading-relaxed text-sand/80 sm:text-[17px]">
            {visibleEvents.length > 1 ? "Two unforgettable celebrations. One extraordinary escape into nature." : visibleEvents[0].event.dateLabel}
          </p>
        </div>

        <div
          className={`mx-auto grid gap-6 lg:gap-8 ${
            visibleEvents.length > 1
              ? "max-w-md items-stretch lg:max-w-[928px] lg:grid-cols-2"
              : "max-w-md"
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
