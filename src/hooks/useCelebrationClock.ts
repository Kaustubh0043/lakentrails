"use client";

import { useEffect, useState } from "react";
import { managedEvent,useOffers } from "@/components/layout/Offers";
import {
  CELEBRATIONS,
  getCelebrationStatus,
  type CelebrationEvent,
  type CelebrationStatus,
} from "@/lib/celebrations";

export interface CelebrationClockEntry {
  event: CelebrationEvent;
  status: CelebrationStatus;
}

/**
 * Client-side celebration clock.
 *
 * `nowMs` stays `null` until the first animation frame so the server render and
 * the first client render match. All event dates are resolved from the central
 * configuration, never from the visitor's local date formatting.
 */
export function useCelebrationClock(refreshMs = 30_000) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNowMs(Date.now());
    const frame = requestAnimationFrame(update);
    const interval = setInterval(update, refreshMs);

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(interval);
    };
  }, [refreshMs]);

  const offers=useOffers();
  const events: CelebrationClockEntry[] = CELEBRATIONS.flatMap(e=>managedEvent(e,offers)??[]).map((event) => ({
    event,
    status:
      nowMs === null
        ? "upcoming"
        : getCelebrationStatus(event, nowMs),
  }));

  return {
    nowMs,
    isReady: nowMs !== null,
    events,
    visibleEvents: events.filter(({ status }) => status !== "expired"),
  };
}

export function useCelebrationStatus(
  event: CelebrationEvent | null,
  refreshMs = 30_000
) {
  const { nowMs, isReady } = useCelebrationClock(refreshMs);
  const status: CelebrationStatus =
    event === null || nowMs === null
      ? "upcoming"
      : getCelebrationStatus(event, nowMs);

  return { nowMs, isReady, status };
}
