"use client";

import { useEffect, useMemo, useState } from "react";
import { formatCountdownValue, getCountdownParts } from "@/lib/celebrations";

interface CountdownTimerProps {
  targetIso: string;
  liveLabel: string;
  label: string;
  className?: string;
  compact?: boolean;
}

const UNIT_LABELS = ["Days", "Hours", "Minutes", "Seconds"] as const;
const COMPACT_LABELS = ["Days", "Hrs", "Min", "Sec"] as const;

/**
 * Isolated countdown.
 *
 * Only this component subscribes to the one-second clock, so the surrounding
 * event card and the rest of the page never re-render on each tick. The
 * interval is cleared as soon as the target instant is reached.
 */
export default function CountdownTimer({
  targetIso,
  liveLabel,
  label,
  className = "",
  compact = false,
}: CountdownTimerProps) {
  const targetMs = useMemo(() => Date.parse(targetIso), [targetIso]);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    let interval: number | undefined;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);

      if (current >= targetMs && interval !== undefined) {
        window.clearInterval(interval);
        interval = undefined;
      }
    };

    const frame = requestAnimationFrame(tick);
    interval = window.setInterval(tick, 1000);

    return () => {
      cancelAnimationFrame(frame);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [targetMs]);

  const remaining = nowMs === null ? null : getCountdownParts(targetIso, nowMs);
  const isLive = remaining !== null && remaining.totalMs <= 0;

  if (isLive) {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2 ${className}`}
        role="status"
      >
        <span className="relative flex h-2 w-2">
          <span className="festive-live-dot absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D4AF37] opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D4AF37]" />
        </span>
        <span className="font-festive-sans text-[12px] font-semibold tracking-wide text-[#F8E7BD]">
          {liveLabel}
        </span>
      </div>
    );
  }

  const values =
    remaining === null
      ? ["--", "--", "--", "--"]
      : [
          formatCountdownValue(remaining.days),
          formatCountdownValue(remaining.hours),
          formatCountdownValue(remaining.minutes),
          formatCountdownValue(remaining.seconds),
        ];

  const labels = compact ? COMPACT_LABELS : UNIT_LABELS;

  return (
    <div
      className={`grid grid-cols-4 gap-1.5 sm:gap-2 ${className}`}
      role="timer"
      aria-label={`Countdown to ${label}`}
    >
      {labels.map((unit, index) => (
        <div
          key={unit}
          className={`festive-countdown-tile flex flex-col items-center justify-center rounded-xl text-center ${
            compact ? "px-1 py-1.5 sm:px-2" : "px-1.5 py-2 sm:px-2.5 sm:py-2.5"
          }`}
        >
          <span
            className={`block w-full font-festive-countdown font-bold leading-none text-[#FFF5E6] tabular-nums ${
              compact
                ? "text-[clamp(17px,5vw,22px)]"
                : "text-[clamp(21px,5.4vw,30px)]"
            }`}
          >
            {values[index]}
          </span>
          <span
            className={`mt-1.5 block font-festive-sans font-semibold uppercase tracking-[0.1em] text-[#FFF5E6]/60 ${
              compact ? "text-[8px] sm:text-[9px]" : "text-[9px] sm:text-[10px]"
            }`}
          >
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}
