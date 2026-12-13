"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Backwards compatibility for the old single-page hash links
 * (`/#about`, `/#packages`, …). URL fragments never reach the server, so this
 * has to be resolved on the client. Runs once per full page load.
 */
const HASH_ROUTES: Record<string, string> = {
  about: "/about",
  experiences: "/experiences",
  packages: "/packages",
  gallery: "/gallery",
  contact: "/contact",
  celebrations: "/events",
  events: "/events",
};

export default function LegacyHashRedirect() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname !== "/") return;

    const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
    const destination = HASH_ROUTES[hash];
    if (destination) {
      router.replace(destination);
    }
  }, [pathname, router]);

  return null;
}
