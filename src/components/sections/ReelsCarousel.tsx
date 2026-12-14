"use client";

import { useEffect, useRef, useState } from "react";

import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import styles from "./ReelsCarousel.module.css";
import { getEnabledReels } from "@/lib/reels";

function InstagramGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export default function ReelsCarousel() {
  const reels = getEnabledReels();

  const trackRef = useRef<HTMLDivElement>(null);
  const [activeReel, setActiveReel] = useState<number | null>(null);

  const hoverTimer = useRef<number | undefined>(undefined);
  const current = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === current.current && entry.intersectionRatio < 0.35) {
          current.current?.pause();
        }
      }
    }, { threshold: 0.35 });
    // preload="none" only defers the video stream, not its poster.
    const posters = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const player = entry.target as HTMLVideoElement;
        player.poster = player.dataset.poster!;
        posters.unobserve(player);
      }
    }, { rootMargin: "350px 0px" });
    track.querySelectorAll("video").forEach((player) => {
      posters.observe(player);
      observer.observe(player);
    });
    const cancelHover = () => window.clearTimeout(hoverTimer.current);
    const pause = () => {
      cancelHover();
      current.current?.pause();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      posters.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
      pause();
    };
  }, []);

  function play(player: HTMLVideoElement, index: number) {
    if (current.current !== player) current.current?.pause();
    current.current = player;
    if (!player.hasAttribute("src")) player.src = reels[index].video;
    player.muted = true;
    void player.play().catch(() => {
      if (current.current === player && player.paused) setActiveReel(null);
    });
  }

  if (reels.length === 0) return null;

  const scrollByCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-reel-card]");
    const amount = (card?.offsetWidth ?? 200) + 16;
    track.scrollBy({ left: amount * direction, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <section
      id="reels"
      className="relative w-full overflow-hidden border-t border-sand/5 bg-[#020712] py-20 md:py-28"
    >
      <div className="pointer-events-none absolute -left-20 top-10 h-[320px] w-[320px] rounded-full bg-[#8b1e2d]/10 blur-[130px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[360px] w-[360px] rounded-full bg-[#172b49]/40 blur-[140px]" />

      <div className="relative z-10 mx-auto max-w-[1208px] px-4 sm:px-6">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 text-left">
          <div className="max-w-2xl">
            <span className="mb-3 block font-festive-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <InstagramGlyph className="mr-2 inline-block size-4" />Instagram Reels
            </span>
            <h2 className="text-balance font-serif text-[clamp(36px,4vw,56px)] font-semibold leading-[1.05] text-white">
              Experience Lake N Trails
            </h2>
            <p className="mt-3 font-festive-sans text-[14px] leading-relaxed text-sand/70 sm:text-[16px]">
              Real moments. Real adventures.
            </p>
          </div>

          <div className="ml-auto flex gap-2.5">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-sand/20 text-white/80 transition-colors hover:border-sunset/60 hover:text-sunset"
              aria-label="Previous reels"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-sand/20 text-white/80 transition-colors hover:border-sunset/60 hover:text-sunset"
              aria-label="Next reels"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef} data-lenis-prevent-horizontal
          className={styles.track}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {reels.map((reel, index) => (
            <button
              key={reel.id}
              type="button"
              data-reel-card
              className={styles.card}
              aria-label={`${activeReel === index ? "Pause" : "Play"} reel: ${reel.title}`}
              onPointerEnter={(event) => {
                const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
                if (event.pointerType === "mouse" && window.innerWidth >= 768 && !connection?.saveData) {
                  const player = event.currentTarget.querySelector("video")!;
                  window.clearTimeout(hoverTimer.current);
                  hoverTimer.current = window.setTimeout(() => {
                    if (document.hidden || !player.closest("button:hover")) return;
                    const rect = player.getBoundingClientRect();
                    const visible = Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top);
                    if (visible >= rect.height * 0.35) play(player, index);
                  }, 120);
                }
              }}
              onPointerLeave={(event) => {
                window.clearTimeout(hoverTimer.current);
                if (event.pointerType === "mouse" && window.innerWidth >= 768) {
                  event.currentTarget.querySelector("video")?.pause();
                }
              }}
              onClick={(event) => {
                window.clearTimeout(hoverTimer.current);
                const player = event.currentTarget.querySelector("video")!;
                if (player.paused) play(player, index);
                else player.pause();
              }}
            >
              <video
                data-poster={reel.thumbnail}
                muted loop playsInline preload="none" disablePictureInPicture
                aria-hidden="true"
                onPlay={(event) => {
                  if (event.currentTarget !== current.current) event.currentTarget.pause();
                  else setActiveReel(index);
                }}
                onPause={() => setActiveReel((active) => active === index ? null : active)}
              />
              <span className={styles.badge}>{reel.category}</span>
              {activeReel !== index && (
                <span className={styles.play}><Play size={16} fill="currentColor" /></span>
              )}
              <span className={styles.caption}>
                <strong>{reel.title}</strong>
                {reel.description}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
