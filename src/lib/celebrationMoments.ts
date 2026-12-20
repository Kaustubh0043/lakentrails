// Explicit IST offsets keep both countdowns and the overlay on one timeline.
export const CHECK_IN = {
  christmas: "2026-12-25T16:00:00+05:30",
  newYear: "2026-12-31T15:30:00+05:30",
} as const;

export const CHRISTMAS_START = "2026-12-25T00:00:00+05:30";
export const CHRISTMAS_END = "2026-12-26T00:00:00+05:30";
export const GREETING_MS = 60_000;

const newYear = {
  title: "Welcome 2027",
  subtitle: "Happy New Year",
  message: "Here's to new adventures, beautiful destinations, endless happiness and unforgettable memories.",
  closing: "With love, Lake N Trails.",
} as const;

export const CELEBRATION_MOMENTS = [
  {
    id: "christmas-2026",
    targetIso: CHRISTMAS_START,
    title: "Merry Christmas",
    subtitle: "From Lake N Trails",
    message: "May your Christmas be filled with warmth, laughter, unforgettable memories and magical moments under the stars.",
    closing: "Celebrate the magic of togetherness.",
    durationMs: GREETING_MS,
  },
  {
    id: "new-year-checkin",
    targetIso: CHECK_IN.newYear,
    ...newYear,
    durationMs: 9500,
  },
  {
    id: "new-year-midnight",
    targetIso: "2027-01-01T00:00:00+05:30",
    ...newYear,
    durationMs: 11500,
  },
] as const;

export type CelebrationMoment = (typeof CELEBRATION_MOMENTS)[number];

export function getActiveMoment(now: number) {
  return CELEBRATION_MOMENTS.find(({ targetIso }) => {
    const age = now - Date.parse(targetIso);
    return age >= 0 && age < 5 * 60_000;
  });
}

export function getMomentStorageKey(moment: CelebrationMoment) {
  return `lnt:celebration-seen:${moment.id}`;
}
