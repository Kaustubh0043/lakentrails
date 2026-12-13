"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import {
  CELEBRATION_MOMENTS,
  MOMENT_PALETTES,
  getActiveMoment,
  getMomentById,
  getMomentStorageKey,
  type CelebrationMoment,
} from "@/lib/celebrationMoments";
import { acquireOverlay } from "@/lib/overlay";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  rotation: number;
  spin: number;
  shape: "rect" | "circle" | "snow";
}

const PREVIEW_EVENT = "lnt:preview-celebration";

/** Lightweight canvas particle engine: confetti, fireworks and optional snow. */
function runParticleScene(
  canvas: HTMLCanvasElement,
  moment: CelebrationMoment
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const palette = MOMENT_PALETTES[moment.theme];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const mobile = width < 640;
  const maxParticles = mobile ? 360 : 760;
  const particles: Particle[] = [];

  const random = (min: number, max: number) => min + Math.random() * (max - min);
  const pick = () => palette[Math.floor(Math.random() * palette.length)];

  const pushConfetti = (count: number) => {
    for (let i = 0; i < count; i += 1) {
      const maxLife = random(180, 360);
      particles.push({
        x: random(0, width),
        y: random(-height * 0.35, -10),
        vx: random(-1.6, 1.6),
        vy: random(1.2, 3.6),
        size: random(3, 7),
        color: pick(),
        life: maxLife,
        maxLife,
        gravity: 0.012,
        rotation: random(0, Math.PI * 2),
        spin: random(-0.12, 0.12),
        shape: "rect",
      });
    }
  };

  const pushBurst = (x: number, y: number, count: number) => {
    const base = pick();
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + random(-0.08, 0.08);
      const speed = random(1.8, mobile ? 5 : 7);
      const maxLife = random(55, 120);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: random(1.4, 3.2),
        color: Math.random() < 0.25 ? "#ffffff" : base,
        life: maxLife,
        maxLife,
        gravity: 0.045,
        rotation: 0,
        spin: 0,
        shape: "circle",
      });
    }
  };

  const pushSnow = (count: number) => {
    for (let i = 0; i < count; i += 1) {
      const maxLife = random(320, 640);
      particles.push({
        x: random(0, width),
        y: random(-height, 0),
        vx: random(-0.35, 0.35),
        vy: random(0.35, 1.15),
        size: random(1.2, 3),
        color: "rgba(255,245,230,0.75)",
        life: maxLife,
        maxLife,
        gravity: 0.002,
        rotation: 0,
        spin: 0,
        shape: "snow",
      });
    }
  };

  pushConfetti(mobile ? 70 : 130);
  if (moment.showSnow) pushSnow(mobile ? 60 : 120);

  const start = performance.now();
  let raf = 0;
  let lastConfetti = 0;
  let lastBurst = 0;
  let running = true;

  const draw = (time: number) => {
    if (!running) return;
    const elapsed = time - start;

    ctx.clearRect(0, 0, width, height);

    const spawning = elapsed < moment.durationMs - 900;

    if (spawning && time - lastBurst > (mobile ? 900 : 620)) {
      lastBurst = time;
      const bursts = mobile ? 1 : 2;
      for (let i = 0; i < bursts; i += 1) {
        pushBurst(
          random(width * 0.15, width * 0.85),
          random(height * 0.12, height * 0.55),
          mobile ? 26 : 46
        );
      }
    }

    if (spawning && time - lastConfetti > 1400 && particles.length < maxParticles) {
      lastConfetti = time;
      pushConfetti(mobile ? 18 : 32);
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= 1;
      if (p.life <= 0 || p.y > height + 40) {
        particles.splice(i, 1);
        continue;
      }

      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spin;

      const alpha = Math.min(1, p.life / (p.maxLife * 0.35));

      if (p.shape === "rect") {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.6);
        ctx.restore();
      } else {
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;

    if (elapsed < moment.durationMs) {
      raf = requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  };

  raf = requestAnimationFrame(draw);

  const handleResize = () => {
    resize();
  };

  const handleVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      raf = requestAnimationFrame(draw);
    }
  };

  window.addEventListener("resize", handleResize, { passive: true });
  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", handleResize);
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}

function DevCelebrationPreview() {
  const [open, setOpen] = useState(false);

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="fixed bottom-4 left-4 z-[140] font-festive-sans">
      {open && (
        <div className="mb-2 w-56 rounded-2xl border border-white/15 bg-[#0a1222]/95 p-3 shadow-2xl backdrop-blur">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#D4AF37]">
            Dev celebration preview
          </p>
          <div className="space-y-1.5">
            {CELEBRATION_MOMENTS.map((moment) => (
              <button
                key={moment.id}
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent(PREVIEW_EVENT, { detail: moment.id })
                  );
                  setOpen(false);
                }}
                className="w-full rounded-lg border border-white/10 px-2.5 py-2 text-left text-[12px] font-semibold text-white/85 transition-colors hover:border-[#D4AF37]/50 hover:bg-white/5"
              >
                {moment.title}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="rounded-full border border-white/15 bg-[#0a1222]/90 px-3 py-2 text-[11px] font-semibold text-white/75 shadow-lg backdrop-blur transition-colors hover:border-[#D4AF37]/60 hover:text-[#F8E7BD]"
      >
        ✦ Preview celebrations
      </button>
    </div>
  );
}

export default function CelebrationOverlay() {
  const [moment, setMoment] = useState<CelebrationMoment | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const [reduced, setReduced] = useState(false);

  const showMoment = useCallback(
    (next: CelebrationMoment, preview: boolean) => {
      if (!preview) {
        try {
          if (localStorage.getItem(getMomentStorageKey(next))) return;
          localStorage.setItem(getMomentStorageKey(next), new Date().toISOString());
        } catch {
          // Storage can be unavailable in private mode; still show once.
        }
      }
      setMoment(next);
    },
    []
  );

  // Initial check. Deliberately deferred to the client so server HTML and the
  // first client render match.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const active = getActiveMoment(Date.now());
      if (active) showMoment(active, false);
    });
    return () => cancelAnimationFrame(frame);
  }, [showMoment]);

  // Development-only preview trigger.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;

    const handler = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      const preview = getMomentById(id);
      if (preview) showMoment(preview, true);
    };

    window.addEventListener(PREVIEW_EVENT, handler);
    return () => window.removeEventListener(PREVIEW_EVENT, handler);
  }, [showMoment]);

  // Overlay lifecycle: scroll lock, auto-dismiss and cleanup.
  useEffect(() => {
    if (!moment) return;

    const release = acquireOverlay();
    const timer = window.setTimeout(
      () => setMoment(null),
      moment.durationMs + 700
    );

    return () => {
      window.clearTimeout(timer);
      release();
    };
  }, [moment]);

  // Canvas scene.
  useEffect(() => {
    if (!moment) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setReduced(Boolean(reducedMotion));

    if (reducedMotion) {
      const timer = window.setTimeout(
        () => setMoment(null),
        Math.min(6000, moment.durationMs)
      );
      return () => window.clearTimeout(timer);
    }

    return runParticleScene(canvas, moment);
  }, [moment, reducedMotion]);

  if (!moment) {
    return process.env.NODE_ENV === "production" ? null : (
      <DevCelebrationPreview />
    );
  }

  const isChristmas = moment.theme === "christmas";
  const isMidnight = moment.id === "new-year-midnight";

  return (
    <>
      <div
        className="fixed inset-0 z-[120] overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={moment.title}
      >
        {reduced ? (
          <div
            className="absolute inset-0"
            style={{
              background: isChristmas
                ? "radial-gradient(circle at 50% 30%, #123d2b 0%, #0a1220 55%, #05080f 100%)"
                : "radial-gradient(circle at 50% 30%, #1a2440 0%, #0a1220 55%, #05080f 100%)",
            }}
          />
        ) : (
          <>
            <div className="absolute inset-0 bg-[#04070e]/80" />
            <canvas ref={canvasRef} className="absolute inset-0" aria-hidden="true" />
          </>
        )}

        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center">
          {isMidnight && (
            <span className="mb-4 font-festive-sans text-[11px] font-bold uppercase tracking-[0.32em] text-[#D4AF37]">
              Lake N Trails Exotic Glamping
            </span>
          )}

          <h2
            className="font-festive-display text-[clamp(40px,8vw,92px)] font-extrabold leading-[1.02] text-white drop-shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
            style={{
              color: isChristmas ? "#fff5e6" : "#f8e7bd",
            }}
          >
            {moment.title}
          </h2>

          <p className="mt-4 max-w-xl font-festive-sans text-[clamp(14px,2vw,19px)] font-medium text-white/80">
            {moment.subtitle}
          </p>

          {reduced && (
            <p className="mt-6 max-w-md rounded-full border border-white/15 bg-white/5 px-4 py-2 font-festive-sans text-[12px] text-white/65">
              Animated celebration paused for reduced-motion preference.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMoment(null)}
          className="absolute right-5 top-5 z-20 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-black/40 px-4 py-2.5 font-festive-sans text-[12px] font-semibold text-white/85 backdrop-blur transition-colors hover:border-[#D4AF37]/60 hover:text-[#F8E7BD] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          aria-label="Dismiss celebration"
        >
          <X className="h-4 w-4" />
          Dismiss
        </button>
      </div>

      {process.env.NODE_ENV !== "production" && <DevCelebrationPreview />}
    </>
  );
}
