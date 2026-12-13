"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, Minus, Plus, RotateCcw, X } from "lucide-react";
import type { CelebrationPoster } from "@/lib/celebrations";
import { acquireOverlay } from "@/lib/overlay";

interface PosterPreviewProps {
  open: boolean;
  poster: CelebrationPoster;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export default function PosterPreview({
  open,
  poster,
  onClose,
}: PosterPreviewProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const overlayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ distance: number; scale: number } | null>(null);
  const movedRef = useRef(false);

  const clampOffset = useCallback(
    (x: number, y: number, nextScale: number) => {
      const stage = stageRef.current;
      if (!stage || nextScale <= 1) return { x: 0, y: 0 };
      const rect = stage.getBoundingClientRect();
      const maxX = (rect.width * (nextScale - 1)) / 2;
      const maxY = (rect.height * (nextScale - 1)) / 2;
      return {
        x: clamp(x, -maxX, maxX),
        y: clamp(y, -maxY, maxY),
      };
    },
    []
  );

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const zoomBy = useCallback(
    (delta: number) => {
      setScale((current) => {
        const next = clamp(current + delta, MIN_SCALE, MAX_SCALE);
        if (next === 1) setOffset({ x: 0, y: 0 });
        else setOffset((point) => clampOffset(point.x, point.y, next));
        return next;
      });
    },
    [clampOffset]
  );

  // Reset the zoom state when closing so the poster always reopens fitted.
  const handleClose = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setDragging(false);
    onClose();
  }, [onClose]);

  // Scroll lock and focus restoration.
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const releaseOverlay = acquireOverlay();
    const frame = requestAnimationFrame(() => closeButtonRef.current?.focus());

    return () => {
      cancelAnimationFrame(frame);
      releaseOverlay();
      previousFocusRef.current?.focus();
    };
  }, [open]);

  // Escape + keyboard zoom. Capture phase prevents the parent event modal from
  // also handling the same Escape key.
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
        return;
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomBy(0.5);
      } else if (event.key === "-") {
        event.preventDefault();
        zoomBy(-0.5);
      } else if (event.key === "0") {
        event.preventDefault();
        resetZoom();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [handleClose, open, resetZoom, zoomBy]);

  // Non-passive wheel listener so the poster zooms instead of scrolling.
  useEffect(() => {
    if (!open) return;
    const stage = stageRef.current;
    if (!stage) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      setScale((current) => {
        const next = clamp(
          current - event.deltaY * 0.0018,
          MIN_SCALE,
          MAX_SCALE
        );
        if (next === 1) setOffset({ x: 0, y: 0 });
        return next;
      });
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [open]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;

    const focusable = overlayRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable || focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size === 1) movedRef.current = false;

    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        scale,
      };
      setDragging(false);
      dragRef.current = null;
      return;
    }

    if (scale > 1) {
      setDragging(true);
      dragRef.current = { x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [a, b] = Array.from(pointersRef.current.values());
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const next = clamp(
        (pinchRef.current.scale * distance) / pinchRef.current.distance,
        MIN_SCALE,
        MAX_SCALE
      );
      movedRef.current = true;
      setScale(next);
      setOffset((point) => clampOffset(point.x, point.y, next));
      return;
    }

    if (!dragging || !dragRef.current || scale <= 1) return;

    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) movedRef.current = true;
    dragRef.current = { x: event.clientX, y: event.clientY };
    setOffset((point) => clampOffset(point.x + dx, point.y + dy, scale));
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handleDoubleClick = () => {
    if (scale > 1) resetZoom();
    else setScale(2);
  };

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (movedRef.current) {
      movedRef.current = false;
      return;
    }
    handleClose();
  };

  const previewSrc = poster.previewSrc ?? poster.src;
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={overlayRef}
          id="celebration-poster-preview"
          className="font-festive-sans fixed inset-0 z-[100010] flex flex-col text-[#FFF5E6]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.24 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${poster.alt} - full poster preview`}
          onKeyDown={handleKeyDown}
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 cursor-default bg-[#02060e]/94 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          <div className="relative z-10 flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
                Full poster
              </p>
              <h2 className="mt-0.5 truncate font-festive-display text-base font-semibold text-[#FFF5E6] sm:text-lg">
                {poster.alt}
              </h2>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={handleClose}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/55 text-white/85 backdrop-blur-md transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              aria-label="Close poster preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            ref={stageRef}
            className="relative z-10 flex flex-1 touch-none select-none items-center justify-center overflow-hidden px-3 py-2 sm:px-8"
            onClick={handleStageClick}
            onDoubleClick={handleDoubleClick}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
          >
                {!loaded && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
                  </span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt={poster.alt}
                  width={poster.width}
                  height={poster.height}
                  draggable={false}
                  onLoad={() => setLoaded(true)}
                  className={`max-h-[calc(100vh-10.5rem)] max-w-[94vw] rounded-md object-contain shadow-[0_30px_90px_rgba(0,0,0,0.65)] sm:max-w-[90vw] ${
                    loaded ? "opacity-100" : "opacity-0"
                  } ${scale > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"}`}
                  style={{
                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                    transition:
                      dragging || prefersReducedMotion
                        ? "none"
                        : "transform 180ms ease-out, opacity 200ms ease-out",
                    willChange: "transform",
                  }}
                />
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => zoomBy(-0.5)}
                  disabled={scale <= MIN_SCALE}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                  aria-label="Zoom out"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-12 text-center text-[12px] font-semibold tabular-nums text-[#FFF5E6]/75">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => zoomBy(0.5)}
                  disabled={scale >= MAX_SCALE}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                  aria-label="Zoom in"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition-colors hover:border-[#D4AF37]/60 hover:text-[#D4AF37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                  aria-label="Reset zoom"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <span className="hidden text-[12px] font-medium text-[#FFF5E6]/55 sm:ml-2 sm:inline">
                  Scroll or pinch to zoom - drag to pan
                </span>
              </div>
            </motion.div>
          )}
      </AnimatePresence>,
    document.body
  );
}

