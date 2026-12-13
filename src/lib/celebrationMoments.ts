/**
 * Central timestamps for the full-screen celebration animations.
 *
 * Every instant is written with an explicit IST offset so the trigger is not
 * affected by the visitor's local time zone.
 */
export type CelebrationMomentId =
  | "christmas-2026"
  | "new-year-checkin"
  | "new-year-midnight";

export type CelebrationMomentTheme = "christmas" | "gold" | "spectacular";

export interface CelebrationMoment {
  id: CelebrationMomentId;
  targetIso: string;
  title: string;
  subtitle: string;
  theme: CelebrationMomentTheme;
  /** How long after the trigger a visitor may still see the celebration. */
  replayWindowMs: number;
  /** Total on-screen duration. */
  durationMs: number;
  showSnow: boolean;
}

const MINUTE = 60_000;

export const CELEBRATION_MOMENTS: readonly CelebrationMoment[] = [
  {
    id: "christmas-2026",
    targetIso: "2026-12-25T16:00:00+05:30",
    title: "Merry Christmas!",
    subtitle: "From everyone at Lake N Trails",
    theme: "christmas",
    replayWindowMs: 30 * MINUTE,
    durationMs: 7_500,
    showSnow: true,
  },
  {
    id: "new-year-checkin",
    targetIso: "2026-12-31T15:30:00+05:30",
    title: "The Celebration Begins!",
    subtitle: "Welcome to New Year's Eve at Lake N Trails",
    theme: "gold",
    replayWindowMs: 30 * MINUTE,
    durationMs: 7_500,
    showSnow: false,
  },
  {
    id: "new-year-midnight",
    targetIso: "2027-01-01T00:00:00+05:30",
    title: "Happy New Year 2027!",
    subtitle: "Lake N Trails Exotic Glamping",
    theme: "spectacular",
    replayWindowMs: 45 * MINUTE,
    durationMs: 8_000,
    showSnow: false,
  },
];

export const MOMENT_PALETTES: Record<CelebrationMomentTheme, readonly string[]> = {
  christmas: ["#c8102e", "#0f7a4d", "#fff5e6", "#d4af37", "#8b1e2d"],
  gold: ["#d4af37", "#f8e7bd", "#ffffff", "#c9a227", "#ffd97a"],
  spectacular: [
    "#d4af37",
    "#ff6b35",
    "#38bdf8",
    "#f472b6",
    "#a3e635",
    "#ffffff",
    "#f8e7bd",
  ],
};

export function getMomentById(
  id: string
): CelebrationMoment | undefined {
  return CELEBRATION_MOMENTS.find((moment) => moment.id === id);
}

/**
 * Returns the moment that is currently inside its replay window, if any.
 * `null` means no celebration should be shown.
 */
export function getActiveMoment(nowMs: number): CelebrationMoment | null {
  for (const moment of CELEBRATION_MOMENTS) {
    const target = Date.parse(moment.targetIso);
    if (nowMs >= target && nowMs < target + moment.replayWindowMs) {
      return moment;
    }
  }
  return null;
}

export function getMomentStorageKey(moment: CelebrationMoment): string {
  return `lnt:celebration-seen:${moment.id}`;
}
