"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, MessageCircle, Share2, X } from "lucide-react";
import {
  CELEBRATION_MOMENTS,
  CHRISTMAS_START, CHRISTMAS_END, GREETING_MS,
  getActiveMoment,
  getMomentStorageKey,
  type CelebrationMoment,
} from "@/lib/celebrationMoments";
import styles from "./CelebrationOverlay.module.css";

// Also covers remounts with storage blocked. Preview never claims a real moment.
const seen = new Set<string>();
function claim(moment: CelebrationMoment) {
  const key = getMomentStorageKey(moment);
  if (seen.has(key)) return false;
  seen.add(key);
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      const storage = window[name];
      if (storage.getItem(key)) return false;
      storage.setItem(key, new Date().toISOString());
      break;
    } catch {
      // Private browsing or quota limits: try the next persistence level.
    }
  }
  return true;
}

function DevCelebrationPreview({ show }: { show: (moment: CelebrationMoment | null) => void }) {
  const [open, setOpen] = useState(false);
  const labels = ["Christmas snowfall", "Check-in fireworks", "Midnight fireworks"];
  return (
    <div className="fixed bottom-4 left-14 z-[100021] font-sans text-sm">
      {open && (
        <div className="mb-2 grid gap-1 rounded-2xl border border-white/15 bg-[#0a1222] p-3">
          {CELEBRATION_MOMENTS.map((moment, index) => (
            <button key={moment.id} type="button" className="rounded-lg p-3 text-left hover:bg-white/10"
              onClick={() => { show(moment); setOpen(false); }}>
              {labels[index]}
            </button>
          ))}
          <button type="button" className="p-3 text-left text-amber-200"
            onClick={() => { show(null); setOpen(false); }}>Stop animation</button>
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="rounded-full border border-white/15 bg-[#0a1222] px-3 py-2">
        Preview celebrations
      </button>
    </div>
  );
}

const snowKey = "lnt:christmas-2026:snow-off";
function useEffectPreference(key: string) {
  const [off, setOff] = useState(() => {
    try { return localStorage.getItem(key) === "1"; } catch { return false; }
  });
  function toggle() {
    setOff(!off);
    try { localStorage.setItem(key, off ? "0" : "1"); } catch { /* Keep the in-page choice. */ }
  }
  return [off, toggle] as const;
}

function DaySnow({ off, toggle }: { off: boolean; toggle: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = document.getElementById("christmas-snow-control");
  const enabled = !off;
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    void import("./celebrationScene").then(({ runScene }) => {
      if (!disposed && canvas.current) stop = runScene(canvas.current, CELEBRATION_MOMENTS[0], false, true);
    }).catch(() => { /* Decorative only. */ });
    return () => { disposed = true; stop?.(); };
  }, [enabled]);
  return <>
    {enabled && <canvas ref={canvas} className={styles.snow} data-christmas-snow aria-hidden="true" />}
    {slot && createPortal(
      <button type="button" className="min-h-11 text-left hover:text-[#E8CF99]" onClick={toggle}>{off ? "Enable snowfall" : "Disable snowfall"}</button>, slot)}
  </>;
}

function Greeting({ moment, dismiss, still, toggle }: { still: boolean; toggle: () => void; moment: CelebrationMoment; dismiss: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [sharing, setSharing] = useState(false);
  const [options, setOptions] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const remaining = useRef(GREETING_MS);
  const wishes = [moment.title, moment.subtitle, "", moment.message, moment.closing,
    "", "Lake N Trails · https://lakentrails.in"].join("\n");

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector("h2")?.focus({ preventScroll: true });
    return () => element.close();
  }, []);

  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    void import("./celebrationScene").then(({ runScene }) => {
      if (!disposed && canvas.current) stop = runScene(canvas.current, moment, still);
    }).catch(() => { /* Keep the greeting and controls available offline. */ });
    return () => { disposed = true; stop?.(); };
  }, [moment, still]);

  useEffect(() => {
    if (sharing || options) return;
    const start = performance.now();
    const timer = window.setTimeout(dismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - start));
    };
  }, [dismiss, sharing, options]);

  async function share() {
    setFeedback("");
    setManualCopy(false);
    if (options) return setOptions(false);
    if (!navigator.share) return setOptions(true);
    setSharing(true);
    try {
      await navigator.share({ text: wishes });
    } catch {
      setOptions(true);
    } finally {
      setSharing(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(wishes);
      setFeedback("Wishes copied");
    } catch {
      setManualCopy(true);
      setFeedback("Select the message below to copy it.");
    }
  }

  return (
    <dialog ref={dialog} className={styles.overlay} data-celebration={moment.id}
      aria-labelledby="festive-title" aria-describedby="festive-wishes" data-lenis-prevent
      onCancel={event => { event.preventDefault(); dismiss(); }}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className={styles.scene}>
        <div className={styles.message}>
          <h2 id="festive-title" tabIndex={-1}>{moment.title}</h2>
          <p className={styles.subtitle}>{moment.subtitle}</p>
          <p id="festive-wishes">{moment.message}</p>
          <p className={styles.closing}>{moment.closing}</p>
          <div className={styles.controls}>
            <button type="button" className={styles.share} disabled={sharing} onClick={share}>
              <Share2 size={18} aria-hidden="true" /> {options ? "Close sharing" : "Share Wishes"}
            </button>
          </div>
          {options && <div className={styles.controls}>
            <a href={"https://wa.me/?text=" + encodeURIComponent(wishes)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={17} /> WhatsApp
            </a>
            <button type="button" onClick={copy}><Copy size={16} /> Copy message</button>
          </div>}
          {feedback && <p role="status">{feedback}</p>}
          {manualCopy && <textarea readOnly aria-label="Wishes to copy" onFocus={e => e.target.select()} value={wishes} />}
        </div>
      </div>
      <button type="button" className={styles.motion} onClick={toggle}>
        {still ? "Resume effects" : "Stop effects"}
      </button>
      <button type="button" className={styles.dismiss} onClick={dismiss} aria-label="Dismiss celebration">
        <X size={18} aria-hidden="true" /> Dismiss
      </button>
    </dialog>
  );
}

export default function CelebrationOverlay() {
  const [active, setActive] = useState<{ moment: CelebrationMoment; key: number } | null>(null);
  const [snowDay, setSnowDay] = useState(false);
  const snow = useEffectPreference(snowKey);
  const fireworks = useEffectPreference("lnt:new-year-2027:fireworks-off");
  const [still, toggle] = active?.moment.id === "christmas-2026" ? snow : fireworks;
  const sequence = useRef(0);
  const show = useCallback((moment: CelebrationMoment | null) => {
    setActive(moment ? { moment, key: ++sequence.current } : null);
  }, []);
  const dismiss = useCallback(() => show(null), [show]);

  useEffect(() => {
    let alarm: number;
    const suspend = () => {
      window.clearTimeout(alarm);
      setSnowDay(false);
    };
    const check = () => {
      if (document.hidden) return suspend();
      window.clearTimeout(alarm);
      const now = Date.now();
      const snow = now >= Date.parse(CHRISTMAS_START) && now < Date.parse(CHRISTMAS_END);
      setSnowDay(snow);
      const current = getActiveMoment(now);
      if (current && claim(current)) show(current);
      const next = CELEBRATION_MOMENTS.find(m => Date.parse(m.targetIso) > now);
      const boundary = snow ? CHRISTMAS_END : next?.targetIso;
      if (boundary) {
        // Browsers clamp delays beyond the signed 32-bit timeout range.
        alarm = window.setTimeout(check, Math.min(2_147_483_647, Date.parse(boundary) - now));
      }
    };
    alarm = window.setTimeout(check, 0);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("pagehide", suspend);
    return () => {
      window.clearTimeout(alarm);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("pagehide", suspend);
    };
  }, [show]);

  return (
    <>
      {snowDay && !active && <DaySnow off={snow[0]} toggle={snow[1]} />}
      {active && <Greeting still={still} toggle={toggle} key={active.key} moment={active.moment} dismiss={dismiss} />}
      {process.env.NODE_ENV === "development" && <DevCelebrationPreview show={show} />}
    </>
  );
}
