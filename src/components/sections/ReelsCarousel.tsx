"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { acquireOverlay } from "@/lib/overlay";
import {
  getEnabledReels,
  getReelEmbedUrl,
  type InstagramReel,
} from "@/lib/reels";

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

const DEV_PLACEHOLDERS: readonly InstagramReel[] = [
  {
    id: "placeholder-sunset",
    permalink: "",
    thumbnail: "",
    title: "Lakeside sunset",
    description: "Placeholder card — add a real public reel link.",
    category: "Preview",
    displayOrder: 1,
    enabled: false,
  },
  {
    id: "placeholder-campfire",
    permalink: "",
    thumbnail: "",
    title: "Campfire nights",
    description: "Placeholder card — add a real public reel link.",
    category: "Preview",
    displayOrder: 2,
    enabled: false,
  },
  {
    id: "placeholder-kayak",
    permalink: "",
    thumbnail: "",
    title: "Morning kayaking",
    description: "Placeholder card — add a real public reel link.",
    category: "Preview",
    displayOrder: 3,
    enabled: false,
  },
  {
    id: "placeholder-pool",
    permalink: "",
    thumbnail: "",
    title: "Pool afternoons",
    description: "Placeholder card — add a real public reel link.",
    category: "Preview",
    displayOrder: 4,
    enabled: false,
  },
  {
    id: "placeholder-dogs",
    permalink: "",
    thumbnail: "",
    title: "Pet celebrations",
    description: "Placeholder card — add a real public reel link.",
    category: "Preview",
    displayOrder: 5,
    enabled: false,
  },
  {
    id: "placeholder-riders",
    permalink: "",
    thumbnail: "",
    title: "Rider's pitstop",
    description: "Placeholder card — add a real public reel link.",
    category: "Preview",
    displayOrder: 6,
    enabled: false,
  },
];

interface ReelModalProps {
  reel: InstagramReel;
  onClose: () => void;
}

function ReelModal({ reel, onClose }: ReelModalProps) {
  const [embedLoaded, setEmbedLoaded] = useState(false);
  const [embedReady, setEmbedReady] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const embedUrl = getReelEmbedUrl(reel.permalink);
  const isLocalVideo = Boolean(reel.video);

  useEffect(() => {
    const release = acquireOverlay();
    const frame = requestAnimationFrame(() => closeRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      release();
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={reel.title}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-white/12 bg-[#060d1b] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-festive-sans text-[14px] font-bold text-white">
              {reel.title}
            </p>
            {reel.category && (
              <p className="mt-0.5 font-festive-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                {reel.category}
              </p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/80 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            aria-label="Close reel preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-[9/16] max-h-[70vh] w-full bg-black">
          {isLocalVideo ? (
            <video
              key={reel.id}
              src={reel.video}
              poster={reel.thumbnail || undefined}
              controls
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-contain"
            >
              Your browser does not support embedded video.
            </video>
          ) : (
            <>
          {!embedLoaded && (
            <div className="absolute inset-0">
              {reel.thumbnail ? (
                <Image
                  src={reel.thumbnail}
                  alt={reel.title}
                  fill
                  sizes="420px"
                  className="object-cover opacity-70"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-[#172b49] to-[#060d1b]" />
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 px-6 text-center">
                <p className="font-festive-sans text-[12px] leading-relaxed text-white/75">
                  This preview is loaded from Instagram and may set cookies.
                </p>
                <button
                  type="button"
                  onClick={() => setEmbedLoaded(true)}
                  className="rounded-full bg-sunset px-5 py-2.5 font-festive-sans text-[12px] font-bold text-white transition-colors hover:bg-[#fd5e53]"
                >
                  Load Instagram preview
                </button>
              </div>
            </div>
          )}

          {embedLoaded && embedUrl && (
            <>
              {!embedReady && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-festive-sans text-[12px] font-semibold text-white/60">
                    Loading reel…
                  </span>
                </div>
              )}
              <iframe
                src={embedUrl}
                title={`Instagram reel: ${reel.title}`}
                className="absolute inset-0 h-full w-full"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
                onLoad={() => setEmbedReady(true)}
              />
            </>
          )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <p className="line-clamp-2 font-festive-sans text-[12px] leading-relaxed text-white/60">
            {reel.description}
          </p>
          {reel.permalink && /^https:\/\/(www\.)?instagram\.com\/reel\//.test(reel.permalink) && (
            <a
              href={reel.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 py-2 font-festive-sans text-[11px] font-semibold text-white/80 transition-colors hover:border-[#D4AF37]/60 hover:text-[#F8E7BD]"
            >
              <InstagramGlyph className="h-3.5 w-3.5" />
              Watch on Instagram
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ReelsCarousel() {
  const configured = getEnabledReels();
  const usePlaceholders =
    process.env.NODE_ENV !== "production" && configured.length === 0;
  const reels = usePlaceholders ? DEV_PLACEHOLDERS : configured;

  const trackRef = useRef<HTMLDivElement>(null);
  const [activeReel, setActiveReel] = useState<InstagramReel | null>(null);

  if (reels.length === 0) return null;

  const scrollByCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-reel-card]");
    const amount = (card?.offsetWidth ?? 200) + 16;
    track.scrollBy({ left: amount * direction, behavior: "smooth" });
  };

  return (
    <section
      id="reels"
      className="relative w-full overflow-hidden border-t border-sand/5 bg-[#020712] py-20 md:py-28"
    >
      <div className="pointer-events-none absolute -left-20 top-10 h-[320px] w-[320px] rounded-full bg-[#8b1e2d]/10 blur-[130px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[360px] w-[360px] rounded-full bg-[#172b49]/40 blur-[140px]" />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-6 md:px-12">
        <div className="mb-9 flex flex-col gap-5 text-left md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <span className="mb-3 block font-festive-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              Moments at Lake N Trails
            </span>
            <h2 className="font-festive-display text-[clamp(30px,3.6vw,48px)] font-extrabold leading-[1.05] text-white">
              Memories Made in Nature
            </h2>
            <p className="mt-3 font-festive-sans text-[14px] leading-relaxed text-sand/70 sm:text-[16px]">
              Real experiences. Unforgettable memories.
            </p>
          </div>

          <div className="flex gap-2.5 self-start md:self-auto">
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
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 scrollbar-hide"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {reels.map((reel) => {
            const isPlaceholder = !reel.permalink && !reel.video;
            const isInstagram = /^https:\/\/(www\.)?instagram\.com\/reel\//.test(
              reel.permalink
            );
            return (
              <button
                key={reel.id}
                type="button"
                data-reel-card
                onClick={() => !isPlaceholder && setActiveReel(reel)}
                disabled={isPlaceholder}
                aria-label={
                  isPlaceholder
                    ? `${reel.title} placeholder`
                    : `Play reel: ${reel.title}`
                }
                className={`dark-force group relative w-[168px] shrink-0 snap-start overflow-hidden rounded-[18px] border border-white/10 text-left transition-all duration-300 sm:w-[190px] lg:w-[204px] ${
                  isPlaceholder
                    ? "cursor-not-allowed opacity-80"
                    : "cursor-pointer hover:-translate-y-1 hover:border-[#D4AF37]/45"
                }`}
              >
                <div className="relative aspect-[9/16] w-full overflow-hidden bg-gradient-to-b from-[#172b49] via-[#0a1426] to-[#050a14]">
                  {reel.thumbnail ? (
                    <Image
                      src={reel.thumbnail}
                      alt={reel.title}
                      fill
                      loading="lazy"
                      sizes="(min-width: 1024px) 204px, 190px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
                      <span className="font-festive-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">
                        {isPlaceholder ? "Preview placeholder" : reel.title}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

                  <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </span>

                  <div className="absolute inset-x-0 bottom-0 p-3">
                    {reel.category && (
                      <span className="mb-1 block font-festive-sans text-[9px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]">
                        {reel.category}
                      </span>
                    )}
                    <span className="block font-festive-sans text-[13px] font-bold leading-tight text-white">
                      {reel.title}
                    </span>
                    <span className="mt-1 line-clamp-2 block font-festive-sans text-[10px] leading-snug text-white/65">
                      {reel.description}
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1 font-festive-sans text-[10px] font-semibold text-white/55">
                      {isInstagram ? (
                        <>
                          <InstagramGlyph className="h-3 w-3" />
                          Instagram
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          Watch reel
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {usePlaceholders && (
          <p className="mt-4 font-festive-sans text-[11px] font-medium text-sand/45">
            Development preview only — this section stays hidden in production
            until real Instagram reel links are configured.
          </p>
        )}
      </div>

      {activeReel && (
        <ReelModal reel={activeReel} onClose={() => setActiveReel(null)} />
      )}
    </section>
  );
}
