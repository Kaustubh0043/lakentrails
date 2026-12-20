"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
  getCelebrationWhatsAppUrl,
  type CelebrationEvent,
} from "@/lib/celebrations";
import { useCelebrationStatus } from "@/hooks/useCelebrationClock";
import { acquireOverlay } from "@/lib/overlay";
import CountdownTimer from "./CountdownTimer";
import PosterPreview from "./PosterPreview";

interface EventDetailModalProps {
  event: CelebrationEvent;
  onClose: () => void;
}

export default function EventDetailModal({
  event,
  onClose,
}: EventDetailModalProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const { status } = useCelebrationStatus(event);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const posterButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const previewOpenRef = useRef(false);

  useEffect(() => {
    previewOpenRef.current = previewOpen;
  }, [previewOpen]);

  // Close gracefully if the event expires while the modal is open.
  useEffect(() => {
    if (status === "expired") onClose();
  }, [status, onClose]);

  // Lock page scroll (including Lenis) and restore focus on close.
  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const releaseOverlay = acquireOverlay();
    closeButtonRef.current?.focus();

    return () => {
      releaseOverlay();
      previouslyFocusedRef.current?.focus();
    };
  }, []);

  // Escape close + focus trap.
  useEffect(() => {
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape") {
        if (previewOpenRef.current) return;
        keyboardEvent.preventDefault();
        onClose();
        return;
      }

      if (keyboardEvent.key !== "Tab" || previewOpenRef.current) return;

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (keyboardEvent.shiftKey && document.activeElement === first) {
        keyboardEvent.preventDefault();
        last.focus();
      } else if (!keyboardEvent.shiftKey && document.activeElement === last) {
        keyboardEvent.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const isChristmas = event.theme === "christmas";
  const themeClass = isChristmas
    ? "festive-theme-christmas"
    : "festive-theme-new-year";

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-5">
      <motion.div
        className="absolute inset-0 bg-[#02060e]/88 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        id="celebration-event-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`celebration-${event.id}-title`}
        className={`festive-scope ${themeClass} relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#080F20] shadow-[0_30px_120px_rgba(0,0,0,0.7)] sm:rounded-3xl`}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div
          ref={panelRef}
          className="festive-modal-scroll max-h-[92vh] overflow-y-auto overscroll-contain p-5 sm:p-7 lg:p-8"
          data-lenis-prevent
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <span className="font-festive-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                {isChristmas ? "Christmas 2026" : "New Year 2027"}
              </span>
              <span className="mt-2 block font-festive-sans text-[13px] font-medium text-[#FFF5E6]/65">
                {event.dateLabel}
              </span>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-full border border-white/15 bg-white/5 p-2.5 text-[#FFF5E6]/75 transition-colors hover:border-[#D4AF37]/50 hover:text-[#D4AF37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
              aria-label="Close event details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
            {/* Poster */}
            <div className="space-y-3">
              <button
                ref={posterButtonRef}
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="group relative block w-full overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-black/40 p-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
                aria-label={`View full poster for ${event.title}`}
              >
                <Image
                  src={event.poster.src}
                  alt={event.poster.alt}
                  width={event.poster.width}
                  height={event.poster.height}
                  className="mx-auto h-auto max-h-[62vh] w-auto max-w-full rounded-xl object-contain transition-transform duration-500 group-hover:scale-[1.01]"
                  unoptimized
                />
                <span className="mt-2 flex items-center justify-center gap-2 border-t border-[#D4AF37]/15 px-3 py-2.5 text-center font-festive-sans text-[12px] font-semibold text-[#F8E7BD] transition-colors group-hover:text-[#D4AF37]">
                  <Maximize2 className="h-3.5 w-3.5" />
                  View Full Poster
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-3 py-1 font-festive-sans text-[12px] font-semibold text-[#F8E7BD]">
                  <CalendarDays className="h-3 w-3" />
                  {event.dateLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 font-festive-sans text-[12px] font-medium text-[#FFF5E6]/72">
                  <MapPin className="h-3 w-3" />
                  Khopoli
                </span>
              </div>
            </div>

            {/* Details */}
            <div className="min-w-0">
              <h2
                id={`celebration-${event.id}-title`}
                className="font-festive-display text-[32px] font-semibold leading-tight text-[#FFF5E6] sm:text-[36px]"
              >
                {event.title}
              </h2>
              <p className="mt-2 font-festive-sans text-[17px] font-medium leading-relaxed text-[#F8E7BD]">
                {event.subtitle}
              </p>
              <p className="mt-4 font-festive-sans text-[15px] leading-relaxed text-[#FFF5E6]/80">
                {event.description}
              </p>

              <div className="mt-5 rounded-2xl border border-[#D4AF37]/20 bg-black/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2 font-festive-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                    <Clock className="h-3.5 w-3.5" />
                    {status === "live" ? "Happening now" : "Countdown to check-in"}
                  </span>
                  <CountdownTimer
                    targetIso={event.countdownTargetIso}
                    liveLabel={event.liveLabel}
                    label={event.title}
                    compact
                  />
                </div>
              </div>

              {event.schedule.map((section) => (
                <section key={section.heading} className="mt-6">
                  <h3 className="font-festive-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                    {section.heading}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5">
                    {section.items.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2 font-festive-sans text-[14px] leading-relaxed text-[#FFF5E6]/82"
                      >
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#D4AF37]/70" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {event.inclusions && (
                <section className="mt-6">
                  <h3 className="font-festive-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                    Inclusions
                  </h3>
                  <ul className="mt-2.5 grid grid-cols-1 gap-x-5 gap-y-1.5 sm:grid-cols-2">
                    {event.inclusions.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 font-festive-sans text-[14px] leading-relaxed text-[#FFF5E6]/82"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {event.facilities && (
                <section className="mt-6">
                  <h3 className="font-festive-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                    Facilities &amp; Activities
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {event.facilities.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-[#D4AF37]/20 bg-white/5 px-3 py-1.5 font-festive-sans text-[12px] font-medium text-[#FFF5E6]/78"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {event.exclusions && (
                <section className="mt-6">
                  <h3 className="font-festive-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                    Important Exclusions
                  </h3>
                  <ul className="mt-2.5 space-y-1.5">
                    {event.exclusions.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 font-festive-sans text-[14px] leading-relaxed text-[#FFF5E6]/82"
                      >
                        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E5A2A2]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="mt-6 rounded-2xl border border-[#D4AF37]/25 bg-[#D4AF37]/[0.06] p-4">
                <h3 className="font-festive-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                  Pricing
                </h3>
                {event.pricing ? (
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {event.pricing.map((line) => (
                      <div
                        key={line.label}
                        className="rounded-xl border border-white/10 bg-black/20 px-3.5 py-3"
                      >
                        <span className="block font-festive-sans text-base font-medium text-[#FFF5E6]/95">
                          {line.label}
                        </span>
                        <span className="mt-1 block font-festive-sans text-[24px] font-bold leading-tight text-[#FFF5E6]">
                          {line.value}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 flex items-center gap-2 font-festive-sans text-[24px] font-bold leading-tight text-[#FFF5E6]">
                    <Phone className="h-5 w-5 shrink-0 text-[#D4AF37]" />
                    {event.pricingNote ?? "Contact for pricing"}
                  </p>
                )}
                {event.dressCode && (
                  <p className="mt-3 font-festive-sans text-[13px] text-[#FFF5E6]/78">
                    <span className="font-semibold tracking-[0.02em] text-[#D4AF37]">
                      Dress code:
                    </span>{" "}
                    {event.dressCode}
                  </p>
                )}
              </section>

              <section className="mt-6">
                <h3 className="font-festive-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                  Venue
                </h3>
                <p className="mt-2 flex items-start gap-2 font-festive-sans text-[14px] leading-relaxed text-[#FFF5E6]/82">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                  {event.venue}
                </p>
              </section>

              <div className="mt-6 space-y-2 border-t border-[#D4AF37]/15 pt-5">
                {event.promo.map((line) => (
                  <p
                    key={line}
                    className="flex items-start gap-2 font-festive-sans text-[15px] font-medium leading-relaxed text-[#FFF5E6]/90"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                    {line}
                  </p>
                ))}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <a
                  href={getCelebrationWhatsAppUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3.5 font-festive-sans text-[13px] font-bold text-white transition-colors hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <MessageCircle className="h-4 w-4" />
                  Book on WhatsApp
                </a>
                <a
                  href={BOOKING_PHONE_TEL}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-5 py-3.5 font-festive-sans text-[13px] font-bold text-[#F8E7BD] transition-colors hover:bg-[#D4AF37]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                >
                  <Phone className="h-4 w-4" />
                  Call Now
                </a>
              </div>

              <Link
                href={`/events/${event.id}`}
                className="mt-4 flex items-center justify-center gap-1.5 rounded-full py-2 font-festive-sans text-[12px] font-semibold text-[#D4AF37] underline-offset-4 transition-colors hover:text-[#F8E7BD] hover:underline"
              >
                Open full event page
              </Link>

              <p className="mt-2 text-center font-festive-sans text-[13px] font-medium text-[#FFF5E6]/55">
                Bookings: {BOOKING_PHONE_DISPLAY}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      <PosterPreview
        open={previewOpen}
        poster={event.poster}
        onClose={() => {
          setPreviewOpen(false);
          posterButtonRef.current?.focus();
        }}
      />
    </div>
  );
}
