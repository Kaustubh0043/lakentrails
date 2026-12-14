"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  CELEBRATION_MOMENTS,
  getActiveMoment,
  getMomentStorageKey,
  type CelebrationMoment,
} from "@/lib/celebrationMoments";
import styles from "./CelebrationOverlay.module.css";

// Also covers remounts with storage blocked. Preview never claims a real moment.
const seen = new Set<string>();
function claim(moment: CelebrationMoment) {
  const key = getMomentStorageKey(moment);
  if (seen.has(key)) return false;
  seen.add(key);
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      const storage = window[name];
      if (storage.getItem(key)) return false;
      storage.setItem(key, new Date().toISOString());
      break;
    } catch {
      // Private browsing or quota limits: try the next persistence level.
    }
  }
  return true;
}

function DevCelebrationPreview({ show }: { show: (moment: CelebrationMoment | null) => void }) {
  const [open, setOpen] = useState(false);
  const labels = ["Christmas snowfall", "Check-in fireworks", "Midnight fireworks"];
  return (
    <div className="fixed bottom-4 left-14 z-[100021] font-sans text-sm">
      {open && (
        <div className="mb-2 grid gap-1 rounded-2xl border border-white/15 bg-[#0a1222] p-3">
          {CELEBRATION_MOMENTS.map((moment, index) => (
            <button key={moment.id} type="button" className="rounded-lg p-3 text-left hover:bg-white/10"
              onClick={() => { show(moment); setOpen(false); }}>
              {labels[index]}
            </button>
          ))}
          <button type="button" className="p-3 text-left text-amber-200"
            onClick={() => { show(null); setOpen(false); }}>Stop animation</button>
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="rounded-full border border-white/15 bg-[#0a1222] px-3 py-2">
        Preview celebrations
      </button>
    </div>
  );
}

function Greeting({ moment, dismiss }: { moment: CelebrationMoment; dismiss: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const duration = reduced ? 5000 : moment.durationMs;

  useEffect(() => {
    const timer = window.setTimeout(dismiss, duration);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      dismiss();
    };
    window.addEventListener("keydown", escape, true);
    preference.addEventListener("change", dismiss);
    const start = performance.now();
    let disposed = false;
    let stop: (() => void) | undefined;
    if (!reduced) {
      void import("./celebrationScene").then(({ runScene }) => {
        if (!disposed && canvas.current && !document.hidden) {
          stop = runScene(canvas.current, moment, start);
        }
      }).catch(() => { /* The greeting still works offline. */ });
    }
    return () => {
      disposed = true;
      stop?.();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", escape, true);
      preference.removeEventListener("change", dismiss);
    };
  }, [dismiss, duration, moment, reduced]);

  return (
    <div className={styles.overlay} data-celebration={moment.id}>
      <div className={styles.scene} style={{ animationDuration: duration + "ms" }}>
        {!reduced && <canvas ref={canvas} aria-hidden="true" />}
        <div className={styles.message} role="status" aria-atomic="true">
          <h2>{moment.title}</h2>
          {moment.subtitle && <p>{moment.subtitle}</p>}
        </div>
      </div>
      <button type="button" className={styles.dismiss} onClick={dismiss} aria-label="Dismiss celebration">
        <X size={18} aria-hidden="true" /> Dismiss
      </button>
    </div>
  );
}

export default function CelebrationOverlay() {
  const [active, setActive] = useState<{ moment: CelebrationMoment; key: number } | null>(null);
  const sequence = useRef(0);
  const show = useCallback((moment: CelebrationMoment | null) => {
    setActive(moment ? { moment, key: ++sequence.current } : null);
  }, []);
  const dismiss = useCallback(() => show(null), [show]);

  useEffect(() => {
    let alarm: number;
    const suspend = () => {
      window.clearTimeout(alarm);
      dismiss();
    };
    const check = () => {
      if (document.hidden) return suspend();
      window.clearTimeout(alarm);
      const now = Date.now();
      const current = getActiveMoment(now);
      if (current && claim(current)) show(current);
      const next = CELEBRATION_MOMENTS.find(m => Date.parse(m.targetIso) > now);
      if (next) {
        // Browsers clamp delays beyond the signed 32-bit timeout range.
        alarm = window.setTimeout(check, Math.min(2_147_483_647, Date.parse(next.targetIso) - now));
      }
    };
    alarm = window.setTimeout(check, 0);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("pagehide", suspend);
    return () => {
      window.clearTimeout(alarm);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("pagehide", suspend);
    };
  }, [dismiss, show]);

  return (
    <>
      {active && <Greeting key={active.key} moment={active.moment} dismiss={dismiss} />}
      {process.env.NODE_ENV === "development" && <DevCelebrationPreview show={show} />}
    </>
  );
}
