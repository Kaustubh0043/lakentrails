"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import TrailMateLogo from "./TrailMateLogo";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { getOverlayCount, subscribeOverlay } from "@/lib/overlay";
import { AI_CONCIERGE_ENABLED, AI_CONCIERGE_DEV_PREVIEW } from "@/lib/siteFeatures";
import dynamic from "next/dynamic";

const ConciergePanel = dynamic(() => import("@/components/assistance/ConciergePanel"));

const WHATSAPP_URL =
  "https://wa.me/917058434645?text=" +
  encodeURIComponent(
    "Hi Lake N Trails! I would like to know more about your glamping packages and availability."
  );
const PHONE_URL = "tel:+917058434645";
const PHONE_DISPLAY = "+91 7058434645";

type AssistancePanel = "contact" | "ai" | null;

export default function CustomerAssistance() {
  const router = useRouter();
  const [openPanel, setOpenPanel] = useState<AssistancePanel>(null);
  const prefersReducedMotion = useReducedMotion();
  const overlayCount = useSyncExternalStore(
    subscribeOverlay,
    getOverlayCount,
    () => 0
  );
  const overlayOpen = overlayCount > 0;
  const showAiButton = AI_CONCIERGE_ENABLED || AI_CONCIERGE_DEV_PREVIEW;

  const [showWelcome, setShowWelcome] = useState(false);
  useEffect(() => {
    if (!showAiButton || overlayOpen || openPanel) return;
    const dismiss = () => setShowWelcome(false);
    const timer = window.setTimeout(() => {
      if (window.scrollY > 80) return;
      try {
        if (localStorage.getItem("trailmate-welcomed")) return;
        localStorage.setItem("trailmate-welcomed", "1");
        setShowWelcome(true);
        window.addEventListener("scroll", dismiss, { once: true, passive: true });
      } catch {
        // Skip the one-time prompt if storage is blocked.
      }
    }, 1800);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", dismiss);
    };
  }, [showAiButton, overlayOpen, openPanel]);

  const rootRef = useRef<HTMLDivElement>(null);
  const contactTriggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const panelOpen = openPanel === "contact";
  const conciergeOpen = openPanel === "ai";

  // Never compete with a full-screen modal, lightbox or mobile menu. Closing
  // from the overlay subscription (rather than synchronously in an effect)
  // keeps this in sync with the shared lock registry.
  useEffect(
    () =>
      subscribeOverlay(() => {
        if (getOverlayCount() > 0) setOpenPanel(null);
      }),
    []
  );

  useEffect(() => {
    if (openPanel === null) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const frame =
      openPanel === "contact"
        ? requestAnimationFrame(() => closeButtonRef.current?.focus())
        : null;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      setOpenPanel(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpenPanel(null);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [openPanel]);

  const toggleContact = () => {
    if (openPanel === "contact") {
      setOpenPanel(null);
      return;
    }
    setOpenPanel("contact");
  };

  const viewContactDetails = () => {
    setOpenPanel(null);
    router.push("/contact");
  };

  if (overlayOpen) return null;

  return (
    <div
      ref={rootRef}
      className="font-festive-sans fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-[60] flex flex-col items-end gap-3 sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:right-[calc(1.5rem+env(safe-area-inset-right))]"
    >
      <AnimatePresence>
        {panelOpen && (
          <motion.div
            id="customer-assistance-panel"
            role="dialog"
            aria-labelledby="customer-assistance-title"
            data-lenis-prevent
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
            className="customer-assistance-panel w-[min(22rem,calc(100vw-2rem))] max-h-[calc(100vh-9rem)] overflow-y-auto overscroll-contain rounded-2xl p-5 text-left"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/images/logo.webp"
                  alt=""
                  width={34}
                  height={34}
                  className="h-[34px] w-[34px] rounded-full object-contain"
                />
                <div>
                  <span className="block font-festive-display text-[13px] font-semibold leading-tight tracking-[0.12em] text-[#F8E7BD]">
                    LAKE N TRAILS
                  </span>
                  <span className="mt-0.5 block font-festive-sans text-[11px] font-medium text-current opacity-60">
                    Guest assistance
                  </span>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpenPanel(null)}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D4AF37]/25 text-current opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                aria-label="Close assistance panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3
              id="customer-assistance-title"
              className="mt-5 font-festive-display text-[24px] font-semibold leading-tight"
            >
              How can we help you?
            </h3>
            <p className="mt-2 font-festive-sans text-[14px] leading-relaxed opacity-70">
              Our team can help with packages, celebrations and booking
              enquiries.
            </p>

            <div className="mt-5 space-y-2.5">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 font-festive-sans text-[13px] font-bold text-white transition-colors hover:bg-emerald-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp enquiry
              </a>
              <a
                href={PHONE_URL}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-4 py-3 font-festive-sans text-[13px] font-bold text-[#F8E7BD] transition-colors hover:bg-[#D4AF37]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <Phone className="h-4 w-4" />
                Call us
              </a>
              <button
                type="button"
                onClick={viewContactDetails}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 font-festive-sans text-[13px] font-semibold underline-offset-4 transition-opacity hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                View contact details
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-center font-festive-sans text-[12px] font-medium opacity-60">
              {PHONE_DISPLAY}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {conciergeOpen && (
          <motion.div
            className="max-sm:fixed max-sm:inset-x-0 max-sm:top-0 max-sm:z-10"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: prefersReducedMotion ? 0.12 : 0.22 }}
          >
            <ConciergePanel onClose={() => setOpenPanel(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col items-center gap-3">
        {showAiButton && (
          <div className="group relative">
            <button
              type="button"
              onClick={() => {
                setShowWelcome(false);
                try {
                  localStorage.setItem("trailmate-welcomed", "1");
                } catch {
                  // Opening chat does not require storage.
                }
                setOpenPanel(conciergeOpen ? null : "ai");
              }}
              aria-haspopup="dialog"
              aria-expanded={conciergeOpen}
              aria-controls="concierge-panel"
              aria-label="Ask TrailMate"
              className="block size-14 cursor-pointer rounded-full shadow-md hover:shadow-[0_0_20px_rgba(218,180,107,0.5)] focus-visible:outline-2 focus-visible:outline-[#d4af37] motion-safe:transition-[scale,box-shadow] motion-safe:duration-200 motion-safe:hover:scale-105 motion-safe:active:scale-95 md:size-16"
            >
              <TrailMateLogo />
            </button>
            {!openPanel && (showWelcome ? (
              <div className="dark-force absolute right-full top-1/2 mr-2 flex w-max max-w-[calc(100vw-6rem)] -translate-y-1/2 items-center rounded-2xl border border-[#c6a66b]/60 bg-[#123528] pl-3 text-xs font-medium text-white shadow-lg">
                <button type="button" className="cursor-pointer py-3 text-left" onClick={() => {
                  setShowWelcome(false);
                  setOpenPanel("ai");
                }}><strong className="font-medium text-white">Planning your stay? Ask me!</strong></button>
                <button type="button" aria-label="Dismiss welcome" className="grid size-9 shrink-0 cursor-pointer place-items-center" onClick={() => setShowWelcome(false)}>
                  <X size={15} />
                </button>
              </div>
            ) : (
              <span role="tooltip" className="customer-assistance-tooltip pointer-events-none absolute right-full top-1/2 mr-2 w-max -translate-y-1/2 rounded-xl bg-[#123528] px-3 py-2 text-xs text-white opacity-0 shadow-md group-hover:opacity-100 group-focus-within:opacity-100">
                Ask TrailMate
              </span>
            ))}
          </div>
        )}
        <div className="group relative">
          <button
            ref={contactTriggerRef}
            type="button"
            onClick={toggleContact}
            aria-haspopup="dialog"
            aria-expanded={panelOpen}
            aria-controls="customer-assistance-panel"
            aria-label="Contact us"
            aria-describedby="contact-tooltip"
            className="customer-assistance-trigger flex size-14 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#C6A66B] motion-safe:transition-[scale,box-shadow] motion-safe:duration-200 motion-safe:hover:scale-105 motion-safe:active:scale-95 md:size-16"
          >
            {panelOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <MessageCircle className="size-6 md:size-7" strokeWidth={1.65} />
            )}
          </button>
          <span id="contact-tooltip" role="tooltip" className="customer-assistance-tooltip pointer-events-none absolute right-full top-1/2 mr-2 w-max -translate-y-1/2 rounded-xl bg-[#183B2B] px-3 py-2 text-xs text-white opacity-0 shadow-md group-hover:opacity-100 group-focus-within:opacity-100">
            Contact Us
          </span>
        </div>
      </div>
    </div>
  );
}
