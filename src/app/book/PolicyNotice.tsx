"use client";

import { createContext, useContext } from "react";

type Notice = {
  digest: string;
  email: string;
  phone: string;
  marketing: string;
  designation: string;
  cancellation: string[];
  links: { slug: string; title: string }[];
};

export const PolicyNotice = createContext<Notice | null>(null);
export function usePolicyNotice() {
  const notice = useContext(PolicyNotice);
  if (!notice) throw new Error("Booking policy notice missing");
  return notice;
}
