"use client";

import Link from "next/link";
import FestiveCelebrations from "@/components/sections/FestiveCelebrations";
import EventShowcase from "@/components/sections/EventShowcase";
import PageCta from "@/components/layout/PageCta";
import { useSiteActions } from "@/components/layout/SiteActions";
import { useCelebrationClock } from "@/hooks/useCelebrationClock";
import { PublishedOffers,useOffers } from "@/components/layout/Offers";

export default function EventsPageBody() {
  const { openEvent } = useSiteActions();
  const { visibleEvents } = useCelebrationClock(60_000);
  const more = useOffers().some(o=>o.kind==="event"&&o.available);

  return (
    <>
      <FestiveCelebrations onOpenEvent={openEvent} />
      <PublishedOffers kind="event"/>

      {!more&&visibleEvents.length === 0 && (
        <section className="relative w-full border-y border-sand/5 bg-[#030a16] py-16">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="font-serif text-3xl font-light text-white">
              Our festive calendar has wrapped
            </h2>
            <p className="mx-auto mt-3 max-w-xl font-sans text-sm leading-relaxed text-sand/70">
              The Christmas and New Year celebrations have ended. Recurring
              experiences such as Rider&apos;s Special Pitstops and pet
              birthdays continue through the season.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/gallery?filter=Riders%20Special"
                className="rounded-full border border-sand/25 px-6 py-3 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-sunset/60 hover:text-sunset"
              >
                Rider&apos;s Special
              </Link>
              <Link
                href="/gallery?filter=Dog%27s%20Birthday"
                className="rounded-full border border-sand/25 px-6 py-3 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:border-sunset/60 hover:text-sunset"
              >
                Dog&apos;s Birthday
              </Link>
            </div>
          </div>
        </section>
      )}

      <EventShowcase />

      <PageCta
        title="Planning a private celebration?"
        description="Birthdays, anniversaries, corporate offsites or pet parties — we host custom lakeside gatherings all year."
      />
    </>
  );
}
