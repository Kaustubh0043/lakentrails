"use client";

import { useSyncExternalStore, useState } from "react";
import Link from "next/link";

import LoadingScreen from "@/components/sections/LoadingScreen";
import Hero from "@/components/sections/Hero";
import FestiveCelebrations from "@/components/sections/FestiveCelebrations";
import Experiences from "@/components/sections/Experiences";
import ReelsCarousel from "@/components/sections/ReelsCarousel";
import Packages from "@/components/sections/Packages";
import Testimonials from "@/components/sections/Testimonials";
import { useSiteActions } from "@/components/layout/SiteActions";

const subscribe = () => () => {};
function shouldShowIntro() {
  try {
    return window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches && sessionStorage.getItem("hasSeenLoading") !== "true";
  } catch { return false; }
}

export default function HomePageBody() {
  const { openBooking, openEvent } = useSiteActions();
  const [isLoading, setIsLoading] = useState(true);
  const showLoader = useSyncExternalStore(subscribe, shouldShowIntro, () => false);

  const handleLoadingComplete = () => {
    try {
      sessionStorage.setItem("hasSeenLoading", "true");
    } catch {
      // Ignore private-mode storage failures.
    }
    setIsLoading(false);
  };

  return (
    <>
      {isLoading && showLoader && (
        <LoadingScreen onComplete={handleLoadingComplete} />
      )}

      <Hero onOpenBooking={() => openBooking("camping")} />

      <FestiveCelebrations onOpenEvent={openEvent} />

      <Experiences onOpenBooking={openBooking} variant="featured" />

      <ReelsCarousel />

      <Packages onOpenBooking={openBooking} variant="featured" />

      <Testimonials />

      {/* Final booking CTA */}
      <section className="relative w-full overflow-hidden border-t border-sand/5 bg-[#030a16] py-20 md:py-28">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-sunset/8 blur-[130px]" />
        <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
          <span className="mb-3 block font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-sunset">
            Your Escape Starts Here
          </span>
          <h2 className="font-serif text-[clamp(30px,4vw,52px)] font-light leading-tight text-white">
            Ready for the{" "}
            <span className="italic text-sunset">lakeside</span> experience?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl font-sans text-sm leading-relaxed text-sand/70 md:text-base">
            Choose your stay, plan a celebration or simply ask us about
            availability. Our team replies on WhatsApp.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => openBooking("camping")}
              className="w-full cursor-pointer rounded-full bg-sunset px-8 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white shadow-lg shadow-sunset/20 transition-all hover:-translate-y-0.5 hover:bg-[#fd5e53] sm:w-auto"
            >
              Book Your Stay
            </button>
            <Link
              href="/events"
              className="w-full rounded-full border border-sand/25 bg-white/5 px-8 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-all hover:border-sunset/60 hover:text-sunset sm:w-auto"
            >
              Explore Upcoming Events
            </Link>
            <Link
              href="/about"
              className="w-full rounded-full px-8 py-3.5 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-sand/75 transition-colors hover:text-sunset sm:w-auto"
            >
              Discover Lake N Trails
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
