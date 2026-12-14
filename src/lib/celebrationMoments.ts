// Explicit IST offsets keep both countdowns and the overlay on one timeline.
export const CHECK_IN = {
  christmas: "2026-12-25T16:00:00+05:30",
  newYear: "2026-12-31T15:30:00+05:30",
} as const;

export const CELEBRATION_MOMENTS = [
  {
    id: "christmas-2026",
    targetIso: CHECK_IN.christmas,
    title: "Merry Christmas",
    subtitle: "From Lake N Trails",
    durationMs: 9500,
  },
  {
    id: "new-year-checkin",
    targetIso: CHECK_IN.newYear,
    title: "Welcome to the Celebration",
    subtitle: "",
    durationMs: 9500,
  },
  {
    id: "new-year-midnight",
    targetIso: "2027-01-01T00:00:00+05:30",
    title: "Happy New Year 2027",
    subtitle: "From Lake N Trails",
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
