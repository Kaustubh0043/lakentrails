"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Lenis from "lenis";

import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import CustomerAssistance from "@/components/assistance/CustomerAssistance";
import EventDetailModal from "@/components/celebrations/EventDetailModal";
import CelebrationOverlay from "@/components/celebrations/CelebrationOverlay";
import LegacyHashRedirect from "@/components/layout/LegacyHashRedirect";
import {
  SiteActionsProvider,
  type SiteActions,
} from "@/components/layout/SiteActions";
import { getCelebrationById, type CelebrationId } from "@/lib/celebrations";
import { registerLenis } from "@/lib/lenis";

/**
 * Shared public-site chrome: announcement bar, navbar, footer, booking modal,
 * contact widget and the seasonal celebration overlay. Individual routes only
 * provide their page content.
 */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [activeEventId, setActiveEventId] = useState<CelebrationId | null>(null);

  const activeEvent = activeEventId
    ? (getCelebrationById(activeEventId) ?? null)
    : null;

  const openBooking = useCallback(
    (experience = "camping") => {
      router.push(`/book?experience=${encodeURIComponent(experience)}`);
    },
    [router]
  );

  const openEvent = useCallback((id: CelebrationId) => {
    setActiveEventId(id);
  }, []);

  const actions = useMemo<SiteActions>(
    () => ({ openBooking, openEvent }),
    [openBooking, openEvent]
  );

  // One Lenis instance for the whole site. `autoRaf` removes the extra manual
  // requestAnimationFrame loop that the old homepage maintained.
  useEffect(() => {
    // Native scrolling is more comfortable for reduced-motion visitors.
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      touchMultiplier: 1.6,
      autoRaf: true,
    });

    registerLenis(lenis);

    return () => {
      registerLenis(null);
      lenis.destroy();
    };
  }, []);

  return (
    <SiteActionsProvider value={actions}>
      <div className="relative min-h-screen overflow-x-hidden bg-[#030a16] text-[#fcfbf7] selection:bg-sunset selection:text-white">
        <Navbar
          onOpenBooking={() => openBooking("camping")}
          onOpenEvent={openEvent}
        />

        <main className="relative w-full">{children}</main>

        <Footer />
        <CustomerAssistance />
        <CelebrationOverlay />
        <LegacyHashRedirect />

        {activeEvent && (
          <EventDetailModal
            event={activeEvent}
            onClose={() => setActiveEventId(null)}
          />
        )}
      </div>
    </SiteActionsProvider>
  );
}
