"use client";

import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { useSiteActions } from "@/components/layout/SiteActions";
import {
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
} from "@/lib/celebrations";

const WHATSAPP_URL =
  "https://wa.me/917058434645?text=" +
  encodeURIComponent(
    "Hi Lake N Trails! I would like to know more about your glamping packages and availability."
  );

export default function PageCta({
  experience = "camping",
  title = "Plan your lakeside escape",
  description = "Tell us your dates and group size. Our team will share availability and the best package for your stay.",
}: {
  experience?: string;
  title?: string;
  description?: string;
}) {
  const { openBooking } = useSiteActions();

  return (
    <section className="relative w-full overflow-hidden border-t border-sand/5 bg-[#02060f] py-16 md:py-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[280px] w-[480px] -translate-x-1/2 rounded-full bg-sunset/8 blur-[120px]" />
      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <h2 className="font-serif text-[clamp(28px,3.6vw,44px)] font-light leading-tight text-white">
          {title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl font-sans text-sm leading-relaxed text-sand/70">
          {description}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => openBooking(experience)}
            className="w-full cursor-pointer rounded-full bg-sunset px-7 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white shadow-lg shadow-sunset/20 transition-all hover:-translate-y-0.5 hover:bg-[#fd5e53] sm:w-auto"
          >
            Book Your Stay
          </button>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-7 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-emerald-600 sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
          <a
            href={BOOKING_PHONE_TEL}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-sand/20 px-7 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-sand/80 transition-colors hover:border-sunset/50 hover:text-sunset sm:w-auto"
          >
            <Phone className="h-4 w-4" />
            {BOOKING_PHONE_DISPLAY}
          </a>
        </div>

        <p className="mt-5 font-sans text-[11px] text-sand/45">
          Prefer the full overview?{" "}
          <Link href="/contact" className="text-sunset hover:underline">
            Contact the resort
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
