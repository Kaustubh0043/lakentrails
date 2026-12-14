/**
 * Central configuration for seasonal celebrations.
 *
 * Keep all campaign dates, copy, pricing and booking messages here so future
 * seasonal campaigns can be added without touching the presentation layers.
 *
 * All instants are written with an explicit IST offset (+05:30). This avoids
 * the browser's local timezone influencing event status or countdowns.
 */

export const CELEBRATION_TIME_ZONE = "Asia/Kolkata";

export const BOOKING_PHONE_DISPLAY = "+91 7058434645";
export const BOOKING_PHONE_TEL = "tel:+917058434645";
export const BOOKING_WHATSAPP_NUMBER = "917058434645";

import { CHECK_IN } from "./celebrationMoments";

export type CelebrationId = "christmas-2026" | "new-year-2027";
export type CelebrationTheme = "christmas" | "new-year";
export type CelebrationStatus = "upcoming" | "live" | "expired";

export interface CelebrationPoster {
  src: string;
  alt: string;
  width: number;
  height: number;
  /**
   * Higher-quality source loaded only when the customer opens the full-screen
   * poster preview. Cards always use the optimized WebP above.
   */
  previewSrc?: string;
}

export interface CelebrationScheduleSection {
  heading: string;
  items: readonly string[];
}

export interface CelebrationPriceLine {
  label: string;
  value: string;
}

export interface CelebrationAnnouncement {
  id: CelebrationId;
  desktop: string;
  mobile: string;
}

export interface CelebrationNotification {
  id: CelebrationId;
  title: string;
  description: string;
}

export interface CelebrationEvent {
  id: CelebrationId;
  theme: CelebrationTheme;
  title: string;
  subtitle: string;
  description: string;
  dateLabel: string;
  liveLabel: string;
  countdownTargetIso: string;
  expiryIso: string;
  poster: CelebrationPoster;
  highlights: readonly string[];
  schedule: readonly CelebrationScheduleSection[];
  inclusions?: readonly string[];
  facilities?: readonly string[];
  exclusions?: readonly string[];
  pricing?: readonly CelebrationPriceLine[];
  pricingNote?: string;
  dressCode?: string;
  venue: string;
  promo: readonly string[];
  whatsappMessage: string;
  announcement: {
    desktop: string;
    mobile: string;
  };
  notification: {
    title: string;
    description: string;
  };
}

const VENUE = "Lake N Trails Exotic Glamping, Adoshi Dam, Khopoli.";

export const CELEBRATIONS: readonly CelebrationEvent[] = [
  {
    id: "christmas-2026",
    theme: "christmas",
    title: "Christmas Celebration 2026",
    subtitle: "Celebrate the joy of Christmas in the lap of nature.",
    description:
      "This Christmas, escape into nature and celebrate with your loved ones! Join us on 25th December 2026 for a magical Christmas night filled with music, fun, food and unforgettable memories.",
    dateLabel: "25–26 December 2026",
    liveLabel: "Christmas Celebration is live",
    countdownTargetIso: CHECK_IN.christmas,
    expiryIso: "2026-12-26T11:00:00+05:30",
    poster: {
      src: "/images/celebrations/christmas-2026.webp",
      alt: "Christmas Party 2026 at Lake N Trails Exotic Glamping poster",
      width: 1145,
      height: 1374,
      previewSrc: "/images/celebrations/christmas-2026.jpeg",
    },
    highlights: [
      "DJ Night & Karaoke",
      "Cake Cutting & Festive Vibes",
      "Cozy Tent Stay",
    ],
    schedule: [
      {
        heading: "Stay Window",
        items: [
          "Check-in: 25 December 2026, 4:00 PM IST",
          "Check-out: 26 December 2026, 11:00 AM IST",
        ],
      },
    ],
    inclusions: [
      "DJ Night & Karaoke",
      "Christmas Celebration & Cake Cutting",
      "Swimming Pool",
      "Delicious Food",
      "Cozy Tent Stay",
      "Open-Air Movie Screening",
      "High Tea, Dinner & Breakfast",
      "Drawing Activities for Kids",
      "Indoor Games",
    ],
    pricing: [
      { label: "Adults", value: "₹2,999 per person" },
      { label: "Kids below 12 years", value: "₹1,399 per person" },
    ],
    dressCode: "Red or White",
    venue: VENUE,
    promo: [
      "Celebrate Christmas under the stars, surrounded by nature, laughter and festive vibes!",
    ],
    whatsappMessage:
      "Hello Lake N Trails! I am interested in the Christmas Celebration package on 25–26 December 2026. Please share availability and booking details.\n\nNumber of adults:\nNumber of children below 12:",
    announcement: {
      desktop:
        "Christmas at Lake N Trails — 25 December | Explore Package",
      mobile: "Christmas • 25 Dec | Explore",
    },
    notification: {
      title: "Christmas Celebration 2026",
      description:
        "25–26 December · DJ night, cake cutting, tent stay & more. Tap for full details.",
    },
  },
  {
    id: "new-year-2027",
    theme: "new-year",
    title: "Welcome 2027",
    subtitle: "Celebrate New Year's Eve Under the Stars",
    description:
      "Celebrate New Year's Eve amidst beautiful lakes, mountains and nature!",
    dateLabel: "31 December 2026 – 1 January 2027",
    liveLabel: "Welcome 2027 is underway",
    countdownTargetIso: CHECK_IN.newYear,
    expiryIso: "2027-01-02T00:00:00+05:30",
    poster: {
      src: "/images/celebrations/new-year-2027.webp",
      alt: "Welcome 2027 New Year's Eve celebration at Lake N Trails Exotic Glamping poster",
      width: 1254,
      height: 1254,
      previewSrc: "/images/celebrations/new-year-2027.jpeg",
    },
    highlights: [
      "DJ & Dance Party",
      "Bonfire Under the Stars",
      "Midnight Countdown",
    ],
    schedule: [
      {
        heading: "Schedule",
        items: [
          "Check-in: 3:30 PM IST",
          "High Tea: 4:30 PM IST",
          "Swimming Pool: 5:00 PM – 7:00 PM IST",
        ],
      },
      {
        heading: "New Year Party Highlights",
        items: [
          "Karaoke",
          "DJ & Dance Party",
          "Bonfire Under the Stars",
          "Open-Air Movie Screening",
          "Fun Games & Exciting Prizes",
          "Midnight Countdown & Welcome 2027 Celebration",
        ],
      },
      {
        heading: "New Year Morning",
        items: ["Delicious Breakfast", "Kayaking (chargeable)", "Nature Experiences"],
      },
    ],
    facilities: [
      "Swimming Pool",
      "Kayaking",
      "Bonfire",
      "Outdoor Games",
      "Board Games",
      "Movie Theatre",
      "Nature Trails",
    ],
    exclusions: ["Dinner is excluded.", "Kayaking is chargeable."],
    pricingNote: "Contact for Pricing",
    venue: VENUE,
    promo: [
      "Make your first memories of 2027 special!",
      "STAY • PARTY • CELEBRATE • REPEAT!",
    ],
    whatsappMessage:
      "Hello Lake N Trails! I am interested in the Welcome 2027 New Year's Eve celebration on 31 December 2026 – 1 January 2027. Please share package pricing, availability and booking details.\n\nNumber of guests:",
    announcement: {
      desktop:
        "Welcome 2027 — New Year's Eve Celebration | Explore Event",
      mobile: "Welcome 2027 • 31 Dec | Explore",
    },
    notification: {
      title: "Welcome 2027",
      description:
        "31 Dec – 1 Jan · DJ, bonfire, midnight countdown & more. Tap for full details.",
    },
  },
];

export function getCelebrationById(
  id: CelebrationId
): CelebrationEvent | undefined {
  return CELEBRATIONS.find((event) => event.id === id);
}

export function getCelebrationStatus(
  event: CelebrationEvent,
  nowMs: number
): CelebrationStatus {
  if (nowMs >= Date.parse(event.expiryIso)) return "expired";
  if (nowMs >= Date.parse(event.countdownTargetIso)) return "live";
  return "upcoming";
}

/**
 * `null` means "not yet measured on the client" and intentionally treats all
 * celebrations as visible. This keeps the server render and the first client
 * render identical, avoiding hydration mismatches.
 */
export function getVisibleCelebrations(
  nowMs: number | null
): CelebrationEvent[] {
  if (nowMs === null) return [...CELEBRATIONS];
  return CELEBRATIONS.filter(
    (event) => getCelebrationStatus(event, nowMs) !== "expired"
  );
}

export function getFestiveAnnouncements(
  nowMs: number | null
): CelebrationAnnouncement[] {
  return getVisibleCelebrations(nowMs).map((event) => ({
    id: event.id,
    ...event.announcement,
  }));
}

export function getFestiveNotifications(
  nowMs: number | null
): CelebrationNotification[] {
  return getVisibleCelebrations(nowMs).map((event) => ({
    id: event.id,
    ...event.notification,
  }));
}

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getCountdownParts(
  targetIso: string,
  nowMs: number
): CountdownParts {
  const totalMs = Math.max(0, Date.parse(targetIso) - nowMs);
  const totalSeconds = Math.ceil(totalMs / 1000);

  return {
    totalMs,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${BOOKING_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    message
  )}`;
}

export function getCelebrationWhatsAppUrl(event: CelebrationEvent): string {
  return buildWhatsAppUrl(event.whatsappMessage);
}

export function formatCountdownValue(value: number): string {
  return String(value).padStart(2, "0");
}
