import { startLenis, stopLenis } from "./lenis";

/**
 * Shared overlay/scroll-lock registry.
 *
 * Full-screen experiences (event details, poster lightbox, gallery lightbox,
 * mobile menu) all acquire a lock. Only when the last overlay closes is page
 * scrolling restored, so a nested poster preview cannot accidentally unlock
 * the event modal behind it.
 */

let overlayCount = 0;
let releasedScrollState: {
  overflow: string;
  paddingRight: string;
  scrollY: number;
} | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeOverlay(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getOverlayCount(): number {
  return overlayCount;
}

export function acquireOverlay(): () => void {
  if (typeof document === "undefined") return () => {};

  if (overlayCount === 0) {
    releasedScrollState = {
      overflow: document.body.style.overflow,
      paddingRight: document.body.style.paddingRight,
      scrollY: window.scrollY,
    };

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    stopLenis();
  }

  overlayCount += 1;
  emit();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    overlayCount = Math.max(0, overlayCount - 1);

    if (overlayCount === 0 && releasedScrollState) {
      const { overflow, paddingRight, scrollY } = releasedScrollState;
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      releasedScrollState = null;
      window.scrollTo(0, scrollY);
      startLenis();
    }

    emit();
  };
}
