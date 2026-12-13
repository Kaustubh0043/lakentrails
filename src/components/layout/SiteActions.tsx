"use client";

import { createContext, useContext } from "react";
import type { CelebrationId } from "@/lib/celebrations";

export interface SiteActions {
  openBooking: (experience?: string) => void;
  openEvent: (id: CelebrationId) => void;
}

const SiteActionsContext = createContext<SiteActions | null>(null);

export const SiteActionsProvider = SiteActionsContext.Provider;

export function useSiteActions(): SiteActions {
  const context = useContext(SiteActionsContext);
  if (!context) {
    throw new Error("useSiteActions must be used inside <SiteShell>");
  }
  return context;
}
