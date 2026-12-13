import type Lenis from "lenis";

/**
 * The shared site shell owns the single Lenis instance. Modals need to pause
 * it while they are open, so the instance is registered here instead of being
 * attached to `window` or re-implemented per component.
 */
let activeLenis: Lenis | null = null;

export function registerLenis(instance: Lenis | null): void {
  activeLenis = instance;
}

export function stopLenis(): void {
  activeLenis?.stop();
}

export function startLenis(): void {
  activeLenis?.start();
}

export function scrollLenisTo(
  target: string | number,
  options?: { offset?: number; duration?: number }
): boolean {
  if (!activeLenis) return false;
  activeLenis.scrollTo(target, {
    offset: options?.offset ?? -104,
    duration: options?.duration ?? 1.1,
  });
  return true;
}

