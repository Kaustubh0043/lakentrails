"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  MessageCircle,
  Phone,
  Sparkles,
  X,
} from "lucide-react";
import { getOverlayCount, subscribeOverlay } from "@/lib/overlay";
import { AI_CONCIERGE_ENABLED, AI_CONCIERGE_DEV_PREVIEW } from "@/lib/siteFeatures";
import ConciergePanel from "@/components/assistance/ConciergePanel";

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

      <div className="flex flex-col items-end gap-2.5">
        {showAiButton && (
          <button
            type="button"
            onClick={() => setOpenPanel(conciergeOpen ? null : "ai")}
            aria-haspopup="dialog"
            aria-expanded={conciergeOpen}
            aria-controls="concierge-panel"
            title="AI concierge"
            aria-label="Open AI concierge"
            className={`customer-assistance-trigger flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-transform duration-200 hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
              conciergeOpen ? "ring-2 ring-[#D4AF37]/60" : ""
            }`}
          >
            <Sparkles className="h-5 w-5" />
          </button>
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
            title="Contact us"
            className="customer-assistance-trigger flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full transition-transform duration-200 hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#030a16]"
          >
            {panelOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <MessageCircle className="h-[22px] w-[22px]" />
            )}
          </button>
          <span className="customer-assistance-tooltip pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-[#D4AF37]/25 bg-[#080F20]/95 px-2.5 py-1.5 font-festive-sans text-[12px] font-semibold text-[#F8E7BD] opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 sm:block">
            Contact us
          </span>
        </div>
      </div>
    </div>
  );
}
