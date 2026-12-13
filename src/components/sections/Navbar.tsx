"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  getCelebrationById,
  getFestiveAnnouncements,
  getFestiveNotifications,
  type CelebrationId,
} from "@/lib/celebrations";
import { useCelebrationClock } from "@/hooks/useCelebrationClock";
import { acquireOverlay } from "@/lib/overlay";
import NotificationIcon, {
  type NotificationIconKey,
} from "@/components/notifications/NotificationIcon";

interface NavbarProps {
  onOpenBooking: () => void;
  onOpenEvent: (eventId: CelebrationId) => void;
}

type Announcement =
  | {
      id: string;
      kind: "festive";
      eventId: CelebrationId;
      desktop: string;
      mobile: string;
    }
  | {
      id: string;
      kind: "gallery";
      tag: string;
      desktop: string;
      mobile: string;
    };

type NotificationItem =
  | {
      id: string;
      kind: "festive";
      eventId: CelebrationId;
      title: string;
      description: string;
      meta: string;
    }
  | {
      id: string;
      kind: "gallery";
      tag: string;
      title: string;
      description: string;
      meta: string;
    };

const LEGACY_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "riders",
    kind: "gallery",
    tag: "Riders Special",
    desktop:
      "🏍️ Rider's Special Pitstop & Glamping Package — Click to see snaps and videos!",
    mobile: "🏍️ Rider's Special Pitstop — Explore",
  },
  {
    id: "dogs",
    kind: "gallery",
    tag: "Dog's Birthday",
    desktop:
      "🐶 Dog's Birthday Celebration Lakeside Package — Click to see snaps and videos!",
    mobile: "🐶 Dog's Birthday Celebration — Explore",
  },
];

const LEGACY_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "riders",
    kind: "gallery",
    tag: "Riders Special",
    title: "Rider's Special Pitstop",
    description:
      "Breakfast glamping packages & passionate touring gatherings are live. Tap to see media snaps!",
    meta: "Rider's Special",
  },
  {
    id: "dogs",
    kind: "gallery",
    tag: "Dog's Birthday",
    title: "Dog's Birthday Celebration",
    description:
      "Lakeside party lawns & pet-friendly stay packages are live. Tap to see media snaps!",
    meta: "Dog's Birthday",
  },
];

function notificationIconKey(
  notification: NotificationItem
): NotificationIconKey {
  if (notification.kind === "festive") {
    return notification.eventId === "christmas-2026"
      ? "christmas"
      : "new-year";
  }
  return notification.tag === "Riders Special" ? "riders" : "pet-celebration";
}

export default function Navbar({ onOpenBooking, onOpenEvent }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [bannerIdx, setBannerIdx] = useState(0);
  const [isBannerPaused, setIsBannerPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { nowMs } = useCelebrationClock(60_000);
  const router = useRouter();
  const pathname = usePathname();

  const desktopBellRef = useRef<HTMLButtonElement>(null);
  const mobileBellRef = useRef<HTMLButtonElement>(null);
  const notificationTriggerRef = useRef<HTMLButtonElement | null>(null);
  const focusRestoreTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (focusRestoreTimerRef.current !== null) {
        window.clearTimeout(focusRestoreTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setTheme(
        document.documentElement.classList.contains("light") ? "light" : "dark"
      );
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "light") {
      document.documentElement.classList.add("light");
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.classList.remove("light");
      localStorage.setItem("theme", "dark");
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // The fullscreen mobile menu is an overlay: lock page scroll and hide the
  // floating customer-assistance controls while it is open.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    return acquireOverlay();
  }, [isMobileMenuOpen]);

  // Click-outside + Escape dismissal for the notification panel.
  useEffect(() => {
    if (!isNotificationsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-notification-root]")) {
        return;
      }
      setIsNotificationsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsNotificationsOpen(false);

      // The panel stays mounted through its exit animation and would steal
      // focus back to the body when it unmounts. Restore focus afterwards.
      if (focusRestoreTimerRef.current !== null) {
        window.clearTimeout(focusRestoreTimerRef.current);
      }
      focusRestoreTimerRef.current = window.setTimeout(() => {
        notificationTriggerRef.current?.focus();
      }, 400);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isNotificationsOpen]);

  // Move focus into the panel so the arrow-key navigation announced in the
  // panel footer works without requiring an extra Tab press.
  useEffect(() => {
    if (!isNotificationsOpen) return;

    const frame = requestAnimationFrame(() => {
      const panels = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-notification-root] [role="dialog"]'
        )
      );
      const visiblePanel = panels.find(
        (panel) => panel.getBoundingClientRect().width > 0
      );
      visiblePanel
        ?.querySelector<HTMLButtonElement>("[data-notification-item]")
        ?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [isNotificationsOpen]);

  const newFestiveAnnouncements = useMemo<Announcement[]>(() => {
    return getFestiveAnnouncements(nowMs).map((announcement) => ({
      id: announcement.id,
      kind: "festive",
      eventId: announcement.id,
      desktop: announcement.desktop,
      mobile: announcement.mobile,
    }));
  }, [nowMs]);

  const bannerAnnouncements = useMemo(
    () => [...newFestiveAnnouncements, ...LEGACY_ANNOUNCEMENTS],
    [newFestiveAnnouncements]
  );

  // Rotation pauses on hover/keyboard focus or when reduced motion is preferred.
  useEffect(() => {
    if (
      isBannerPaused ||
      prefersReducedMotion ||
      bannerAnnouncements.length < 2
    ) {
      return;
    }

    const interval = setInterval(() => {
      setBannerIdx((current) => (current + 1) % bannerAnnouncements.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isBannerPaused, prefersReducedMotion, bannerAnnouncements.length]);

  const notifications = useMemo<NotificationItem[]>(() => {
    const festive: NotificationItem[] = getFestiveNotifications(nowMs).map(
      (notification) => ({
        id: notification.id,
        kind: "festive",
        eventId: notification.id,
        title: notification.title,
        description: notification.description,
        meta:
          getCelebrationById(notification.id)?.dateLabel ?? "Festive celebration",
      })
    );
    return [...festive, ...LEGACY_NOTIFICATIONS];
  }, [nowMs]);

  const safeBannerIdx =
    bannerAnnouncements.length > 0
      ? bannerIdx % bannerAnnouncements.length
      : 0;
  const activeAnnouncement = bannerAnnouncements[safeBannerIdx];

  const scrollToGallery = (tag: string) => {
    // The gallery now lives on its own route. Keep the existing filter
    // behaviour when already there, otherwise deep-link with a query param.
    if (pathname !== "/gallery") {
      router.push(`/gallery?filter=${encodeURIComponent(tag)}`);
      return;
    }

    const gallerySection = document.getElementById("gallery");
    if (!gallerySection) return;

    gallerySection.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("filter-gallery", { detail: tag }));
    }, 250);
  };

  const handleAnnouncementClick = () => {
    if (!activeAnnouncement) return;

    if (activeAnnouncement.kind === "festive") {
      onOpenEvent(activeAnnouncement.eventId);
      return;
    }

    scrollToGallery(activeAnnouncement.tag);
  };

  const handleAnnouncementKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    handleAnnouncementClick();
  };

  const handleNotificationClick = (notification: NotificationItem) => {
    setIsNotificationsOpen(false);

    if (notification.kind === "festive") {
      onOpenEvent(notification.eventId);
      return;
    }

    scrollToGallery(notification.tag);
  };

  const toggleNotifications = (trigger: HTMLButtonElement) => {
    notificationTriggerRef.current = trigger;
    setIsNotificationsOpen((current) => !current);
  };

  const handleNotificationPanelKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;

    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "[data-notification-item]"
      )
    );
    if (items.length === 0) return;

    const activeIndex = items.indexOf(
      document.activeElement as HTMLButtonElement
    );
    let nextIndex = 0;

    if (event.key === "ArrowDown") {
      nextIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        activeIndex <= 0 ? items.length - 1 : (activeIndex - 1) % items.length;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    event.preventDefault();
    items[nextIndex]?.focus();
  };

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "About", href: "/about" },
    { name: "Experiences", href: "/experiences" },
    { name: "Packages", href: "/packages" },
    { name: "Events", href: "/events" },
    { name: "Gallery", href: "/gallery" },
    { name: "Contact", href: "/contact" },
    { name: "Brochure", href: "/images/brochure.pdf", isExternal: true },
  ];

  const isActiveLink = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const renderNotificationPanel = (id: string, mobile = false) => (
    <motion.div
      id={id}
      role="dialog"
      aria-label="Events and Highlights"
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      onKeyDown={handleNotificationPanelKeyDown}
      data-lenis-prevent
      className={`notification-panel font-festive-sans absolute right-0 top-full z-[999] mt-3 max-h-[min(72vh,30rem)] overflow-y-auto overscroll-contain rounded-2xl p-4 text-left shadow-2xl ${
        mobile
          ? "w-[calc(100vw-2rem)] max-w-[26rem]"
          : "w-[26rem] max-w-[calc(100vw-2rem)]"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <span className="notification-date text-[17px] font-bold leading-tight sm:text-[18px]">
          Events &amp; Highlights
        </span>
        <span className="shrink-0 rounded-full border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-2.5 py-1 font-festive-sans text-[12px] font-semibold text-[#F8E7BD]">
          {notifications.length} new
        </span>
      </div>

      <div className="space-y-2">
        {notifications.map((notification) => (
          <button
            key={notification.id}
            type="button"
            data-notification-item
            onClick={() => handleNotificationClick(notification)}
            className="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-left transition-all duration-200 hover:border-[#D4AF37]/40 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 active:bg-white/10"
          >
            <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-white/[0.04] p-1 sm:h-12 sm:w-12">
              <NotificationIcon
                iconKey={notificationIconKey(notification)}
              />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block font-festive-sans text-[15px] font-bold leading-[1.4] text-[#fcfbf7] sm:text-[16px]">
                {notification.title}
              </span>
              <span className="mt-1 block font-festive-sans text-[13px] font-normal leading-[1.5] text-[#FFF5E6]/70 sm:text-[14px]">
                {notification.description}
              </span>
              <span className="notification-date mt-1.5 block font-festive-sans text-[12px] font-semibold leading-[1.5] sm:text-[13px]">
                {notification.meta}
              </span>
            </span>

            <ChevronRight className="mt-2.5 h-4 w-4 shrink-0 text-[#FFF5E6]/40" />
          </button>
        ))}
      </div>
    </motion.div>
  );

  return (
    <>
      <motion.nav
        className={`fixed left-0 top-0 z-50 w-full transition-all duration-500 ${
          isScrolled
            ? "glass-nav-scrolled shadow-lg"
            : "glass-nav-scrolled"
        }`}
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {/* Single rotating promo bar — festive first, legacy announcements preserved */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleAnnouncementClick}
          onKeyDown={handleAnnouncementKeyDown}
          onMouseEnter={() => setIsBannerPaused(true)}
          onMouseLeave={() => setIsBannerPaused(false)}
          onFocus={() => setIsBannerPaused(true)}
          onBlur={() => setIsBannerPaused(false)}
          aria-label={activeAnnouncement?.desktop ?? "Resort announcement"}
          className="flex w-full cursor-pointer items-center justify-center gap-2 border-b border-white/10 bg-gradient-to-r from-sunset via-[#fd5e53] to-orange-600 px-3 py-2.5 text-center font-festive-sans text-[11px] font-semibold uppercase tracking-[0.04em] text-[#fcfbf7] transition-all duration-300 hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80 sm:px-4 sm:text-[12px]"
        >
          {activeAnnouncement ? (
            <>
              <span className="announcement-bar-text hidden max-w-full truncate md:inline">
                {activeAnnouncement.desktop}
              </span>
              <span className="announcement-bar-text max-w-full truncate md:hidden">
                {activeAnnouncement.mobile}
              </span>
            </>
          ) : (
            <span className="announcement-bar-text max-w-full truncate">
              Welcome to Lake N Trails Exotic Glamping
            </span>
          )}
        </div>

        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 2xl:px-12">
          {/* Logo / Branding */}
          <Link href="/" className="group flex shrink-0 items-center gap-3">
            <img
              src="/images/logo.webp"
              className="h-10 w-10 rounded-full object-contain transition-transform duration-500 group-hover:scale-105"
              alt="Lake N Trails Logo"
            />
            <span className="hidden whitespace-nowrap font-serif text-[17px] font-light tracking-[0.22em] text-white transition-all duration-500 group-hover:text-glow-sunset sm:inline xl:tracking-[0.26em]">
              LAKE N TRAILS
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden items-center gap-4 xl:flex 2xl:gap-6">
            {navLinks.map((link) => {
              const linkClass = `relative whitespace-nowrap font-sans text-[11.5px] font-semibold uppercase tracking-[0.1em] transition-colors duration-300 hover:text-sunset 2xl:text-[12.5px] ${
                isActiveLink(link.href)
                  ? "text-sunset"
                  : isScrolled
                    ? "text-white/90"
                    : "text-sand/80"
              }`;

              if (link.isExternal) {
                return (
                  <a
                    key={link.name}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {link.name}
                  </a>
                );
              }

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  aria-current={isActiveLink(link.href) ? "page" : undefined}
                  className={linkClass}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          {/* CTA & Notification Bell (Desktop) */}
          <div className="relative hidden shrink-0 items-center gap-3 xl:flex 2xl:gap-4">
            <button
              onClick={toggleTheme}
              className="relative cursor-pointer rounded-full border border-sand/15 bg-white/5 p-2.5 text-sand transition-all hover:border-sunset/50 hover:bg-white/10 hover:text-sunset"
              aria-label="Toggle Theme Mode"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <div className="relative" data-notification-root>
              <button
                ref={desktopBellRef}
                type="button"
                onClick={() => toggleNotifications(desktopBellRef.current!)}
                className="relative cursor-pointer rounded-full border border-sand/15 bg-white/5 p-2.5 text-sand transition-all hover:border-sunset/50 hover:bg-white/10 hover:text-sunset focus:outline-none focus-visible:ring-2 focus-visible:ring-sunset/70"
                aria-label={`Notification Center, ${notifications.length} updates`}
                aria-haspopup="true"
                aria-expanded={isNotificationsOpen}
                aria-controls="desktop-events-panel"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 animate-pulse rounded-full bg-sunset shadow-md shadow-sunset/50" />
                )}
              </button>

              <AnimatePresence>
                {isNotificationsOpen &&
                  renderNotificationPanel("desktop-events-panel")}
              </AnimatePresence>
            </div>

            <button
              onClick={onOpenBooking}
              className="glass-button shrink-0 cursor-pointer whitespace-nowrap rounded-full px-5 py-2.5 font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-white 2xl:px-6 2xl:tracking-[0.2em]"
            >
              Book Stay
            </button>
          </div>

          {/* Hamburger Mobile Icon & Notification Bell */}
          <div
            className="relative flex shrink-0 items-center gap-3 xl:hidden"
            data-notification-root
          >
            <button
              ref={mobileBellRef}
              type="button"
              onClick={() => toggleNotifications(mobileBellRef.current!)}
              className="relative cursor-pointer rounded-full border border-sand/15 bg-white/5 p-2 text-sand transition-all hover:border-sunset/50 hover:bg-white/10 hover:text-sunset focus:outline-none focus-visible:ring-2 focus-visible:ring-sunset/70"
              aria-label={`Notification Center, ${notifications.length} updates`}
              aria-haspopup="true"
              aria-expanded={isNotificationsOpen}
              aria-controls="mobile-events-panel"
            >
              <Bell className="h-5 w-5" />
              {notifications.length > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 animate-pulse rounded-full bg-sunset shadow-md shadow-sunset/50" />
              )}
            </button>

            <button
              onClick={toggleTheme}
              className="mr-1 cursor-pointer p-2 text-white transition-colors hover:text-sunset"
              aria-label="Toggle Theme Mode"
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-white transition-colors hover:text-sunset"
              aria-label="Toggle menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>

            <AnimatePresence>
              {isNotificationsOpen &&
                renderNotificationPanel("mobile-events-panel", true)}
            </AnimatePresence>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Fullscreen Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            data-lenis-prevent
            className="fixed inset-0 z-40 flex flex-col items-center overflow-y-auto overscroll-contain pt-32 pb-8 bg-[#030a16]/98 backdrop-blur-xl xl:hidden"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{
              type: "tween",
              duration: 0.5,
              ease: [0.76, 0, 0.24, 1] as const,
            }}
          >
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sunset/5 blur-3xl" />

            <div className="z-10 my-auto flex flex-col items-center gap-4">
              {navLinks.map((link, idx) => {
                const mobileClass = `font-serif text-2xl font-light uppercase tracking-widest transition-all duration-300 hover:text-sunset ${
                  isActiveLink(link.href) ? "text-sunset" : "text-white/80"
                }`;

                return (
                  <motion.div
                    key={link.name}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 + 0.1 }}
                  >
                    {link.isExternal ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={mobileClass}
                      >
                        {link.name}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        aria-current={
                          isActiveLink(link.href) ? "page" : undefined
                        }
                        className={mobileClass}
                      >
                        {link.name}
                      </Link>
                    )}
                  </motion.div>
                );
              })}

              <motion.button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenBooking();
                }}
                className="mt-3 cursor-pointer rounded-full bg-sunset px-10 py-4 font-sans text-xs font-medium uppercase tracking-[0.2em] text-white shadow-lg shadow-sunset/20 transition-all duration-300 hover:bg-[#fd5e53]"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: navLinks.length * 0.05 + 0.1 }}
              >
                Book Your Escape
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
