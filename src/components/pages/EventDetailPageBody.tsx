"use client";
import { managedEvent,useOffers } from "@/components/layout/Offers";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import {
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
  getCelebrationById,
  getCelebrationWhatsAppUrl,
  type CelebrationId,
} from "@/lib/celebrations";
import { useCelebrationStatus } from "@/hooks/useCelebrationClock";
import CountdownTimer from "@/components/celebrations/CountdownTimer";
import PosterPreview from "@/components/celebrations/PosterPreview";

export default function EventDetailPageBody({
  eventId,
}: {
  eventId: CelebrationId;
}) {
  const event = managedEvent(getCelebrationById(eventId),useOffers());
  const { status } = useCelebrationStatus(event ?? null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);

  if (!event) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-[#030a16] px-6 pt-28">
        <div className="text-center">
          <h1 className="font-serif text-3xl text-white">Event not found</h1>
          <p className="mt-3 font-sans text-sm text-sand/70">
            This celebration could not be found.
          </p>
          <Link
            href="/events"
            className="mt-6 inline-flex rounded-full border border-sand/25 px-6 py-3 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-sunset/60 hover:text-sunset"
          >
            Back to events
          </Link>
        </div>
      </section>
    );
  }

  const isChristmas = event.theme === "christmas";

  if (status === "expired") {
    return (
      <section className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-[#030a16] px-6 pb-20 pt-36">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[300px] w-[520px] -translate-x-1/2 rounded-full bg-[#172b49]/40 blur-[130px]" />
        <div className="relative z-10 max-w-2xl text-center">
          <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-sunset">
            {event.dateLabel}
          </span>
          <h1 className="mt-3 font-serif text-[clamp(32px,5vw,54px)] font-light leading-tight text-white">
            This celebration has ended
          </h1>
          <p className="mx-auto mt-4 max-w-xl font-sans text-sm leading-relaxed text-sand/70">
            {event.title} has wrapped up. New seasonal celebrations and
            year-round lakeside experiences are announced on our events page.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/events"
              className="rounded-full bg-sunset px-7 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#fd5e53]"
            >
              Explore upcoming events
            </Link>
            <a
              href={BOOKING_PHONE_TEL}
              className="inline-flex items-center gap-2 rounded-full border border-sand/25 px-7 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-sand/80 transition-colors hover:border-sunset/50 hover:text-sunset"
            >
              <Phone className="h-4 w-4" />
              {BOOKING_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div
      id="event-detail"
      className={`festive-section festive-scope dark-force relative w-full overflow-hidden pb-20 pt-32 md:pt-40 ${
        isChristmas ? "festive-theme-christmas" : "festive-theme-new-year"
      }`}
    >
      <div className="pointer-events-none absolute -left-24 top-24 h-[380px] w-[380px] rounded-full bg-[#8B1E2D]/15 blur-[140px]" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-[420px] w-[420px] rounded-full bg-[#172B49]/45 blur-[150px]" />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 md:px-12">
        <Link
          href="/events"
          className="mb-6 inline-flex items-center gap-1.5 font-festive-sans text-[12px] font-semibold text-[#F8E7BD]/70 transition-colors hover:text-[#D4AF37]"
        >
          <ArrowLeft className="h-4 w-4" />
          All events
        </Link>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
          {/* Poster */}
          <div>
            <button
              ref={previewTriggerRef}
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="group relative block w-full overflow-hidden rounded-[24px] border border-[#D4AF37]/25 bg-[#04100c] p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              aria-label={`View full poster for ${event.title}`}
            >
              <Image
                src={event.poster.src}
                alt={event.poster.alt}
                width={event.poster.width}
                height={event.poster.height}
                priority
                sizes="(min-width: 1024px) 520px, 92vw"
                unoptimized
                className="h-auto w-full rounded-[16px] object-contain"
              />
              <span className="mt-3 flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/20 bg-black/25 px-3 py-2.5 font-festive-sans text-[12px] font-semibold text-[#F8E7BD] transition-colors group-hover:border-[#D4AF37]/50">
                <Maximize2 className="h-3.5 w-3.5" />
                View full poster
              </span>
            </button>
          </div>

          {/* Details */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1.5 font-festive-sans text-[12px] font-semibold text-[#F8E7BD]">
                <CalendarDays className="h-3.5 w-3.5" />
                {event.dateLabel}
              </span>
              {status === "live" && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-emerald-600/80 px-3 py-1.5 font-festive-sans text-[12px] font-semibold text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-200" />
                  Live now
                </span>
              )}
            </div>

            <h1 className="mt-4 font-festive-display text-[clamp(32px,4.8vw,52px)] font-extrabold leading-[1.05] text-[#FFF5E6]">
              {event.title}
            </h1>
            <p className="mt-3 font-festive-sans text-[16px] font-medium leading-relaxed text-[#F8E7BD]/90">
              {event.subtitle}
            </p>
            <p className="mt-4 font-festive-sans text-[15px] leading-relaxed text-[#FFF5E6]/75">
              {event.description}
            </p>

            <div className="mt-6 rounded-2xl border border-[#D4AF37]/20 bg-black/20 p-4">
              <span className="mb-2 block font-festive-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]">
                {status === "live" ? "Happening now" : "Countdown to check-in"}
              </span>
              <CountdownTimer
                targetIso={event.countdownTargetIso}
                liveLabel={event.liveLabel}
                label={event.title}
              />
            </div>

            {event.pricing && (
              <div className="mt-5 grid gap-3 rounded-2xl border border-[#D4AF37]/20 bg-black/20 p-4 sm:grid-cols-2">
                {event.pricing.map((line) => (
                  <div key={line.label}>
                    <span className="block font-festive-sans text-base font-medium text-[#FFF5E6]/95">
                      {line.label}
                    </span>
                    <span className="mt-1 block font-festive-display text-[24px] font-bold text-[#FFF5E6]">
                      {line.value.replace(/\s+per\s+.*$/i, "")}
                      <span className="ml-1 font-festive-sans text-sm font-semibold text-[#FFF5E6]/85">
                        {line.value.match(/per\s+(.*)$/i)?.[0] ?? ""}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!event.pricing && event.pricingNote && (
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#D4AF37]/20 bg-black/20 p-4">
                <div>
                  <span className="block font-festive-sans text-base font-medium text-[#FFF5E6]/95">
                    Pricing
                  </span>
                  <span className="mt-1 block font-festive-display text-[26px] font-extrabold text-[#FFF5E6]">
                    {event.pricingNote}
                  </span>
                </div>
                <a
                  href={BOOKING_PHONE_TEL}
                  className="inline-flex items-center gap-1.5 font-festive-sans text-[12px] font-semibold text-[#F8E7BD]/75 transition-colors hover:text-[#D4AF37]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Call for pricing
                </a>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <a
                href={getCelebrationWhatsAppUrl(event)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 font-festive-sans text-[13px] font-bold text-white transition-colors hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                Book on WhatsApp
              </a>
              <a
                href={BOOKING_PHONE_TEL}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-5 py-3.5 font-festive-sans text-[13px] font-bold text-[#F8E7BD] transition-colors hover:bg-[#D4AF37]/20"
              >
                <Phone className="h-4 w-4" />
                {BOOKING_PHONE_DISPLAY}
              </a>
            </div>

            <p className="mt-4 flex items-start gap-2 font-festive-sans text-[15px] font-medium leading-relaxed text-[#FFF5E6]/85">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]/70" />
              {event.venue}
            </p>
          </div>
        </div>

        {/* Schedule + inclusions */}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {event.schedule.map((section) => (
            <div
              key={section.heading}
              className="rounded-2xl border border-[#D4AF37]/18 bg-black/20 p-5"
            >
              <h2 className="flex items-center gap-2 font-festive-display text-[18px] font-bold text-[#FFF5E6]">
                <Clock className="h-4 w-4 text-[#D4AF37]" />
                {section.heading}
              </h2>
              <ul className="mt-3 space-y-2">
                {section.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 font-festive-sans text-[14px] leading-relaxed text-[#FFF5E6]/80"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]/70" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {event.inclusions && (
            <div className="rounded-2xl border border-[#D4AF37]/18 bg-black/20 p-5">
              <h2 className="font-festive-display text-[18px] font-bold text-[#FFF5E6]">
                Inclusions
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {event.inclusions.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 font-festive-sans text-[13px] leading-snug text-[#FFF5E6]/80"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {event.facilities && (
            <div className="rounded-2xl border border-[#D4AF37]/18 bg-black/20 p-5">
              <h2 className="font-festive-display text-[18px] font-bold text-[#FFF5E6]">
                Facilities
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {event.facilities.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-[#D4AF37]/20 bg-[#D4AF37]/5 px-3 py-1.5 font-festive-sans text-[12px] font-medium text-[#F8E7BD]/85"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {event.exclusions && (
            <div className="rounded-2xl border border-[#E5A2A2]/25 bg-[#8B1E2D]/10 p-5">
              <h2 className="flex items-center gap-2 font-festive-display text-[18px] font-bold text-[#FFF5E6]">
                <X className="h-4 w-4 text-[#E5A2A2]" />
                Please note
              </h2>
              <ul className="mt-3 space-y-2">
                {event.exclusions.map((item) => (
                  <li
                    key={item}
                    className="font-festive-sans text-[13px] leading-relaxed text-[#FFF5E6]/80"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {event.dressCode && (
          <p className="mt-6 rounded-2xl border border-[#D4AF37]/18 bg-black/20 px-5 py-4 font-festive-sans text-[13px] text-[#FFF5E6]/75">
            <span className="font-bold text-[#F8E7BD]">Dress code:</span>{" "}
            {event.dressCode}
          </p>
        )}
      </div>

      {previewOpen && (
        <PosterPreview
          open
          poster={event.poster}
          onClose={() => {
            setPreviewOpen(false);
            previewTriggerRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
