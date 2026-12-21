"use client";

import { BadgeCheck, ExternalLink, Info, Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { notice, quote, type Booking } from "@/lib/booking";
import { usePolicyNotice } from "./PolicyNotice";
import { measure } from "@/lib/management/metrics";

type Result = { reference: string; status: string };
type Props = {
  booking: Booking;
  onSaved: (result: Result) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
};

export async function requestBooking(action: string, email: string, data: object = {}) {
  const response = await fetch("/api/booking", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, email, ...data }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Please retry.");
  return result;
}

export function whatsappLink(booking: Booking, reference: string) {
  const price = quote(booking);
  const text = ["Lake N Trails · Booking enquiry " + reference, booking.name, price.packageName,
    booking.checkIn + " – " + booking.checkOut, price.duration, price.guests, ...price.lines,
    "Please confirm availability and final pricing."].join("\n");
  return "https://wa.me/917058434645?text=" + encodeURIComponent(text);
}

const button = "flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 font-semibold transition-colors disabled:opacity-55 enabled:cursor-pointer";
const gold = button + " bg-[#E8CF99] text-[#091425] enabled:hover:bg-[#f7dfb0]";
const check = "mt-0.5 size-5 shrink-0 cursor-pointer accent-[#E8CF99]";
const row = "flex items-start gap-3 cursor-pointer";

export function PolicyLink({ slug, children }: { slug: string; children: React.ReactNode }) {
  return <a href={"/legal/" + slug} target="_blank" rel="noopener"
    className="inline-block max-w-full text-[#E8CF99] font-medium hover:underline underline-offset-4">
    {children}<ExternalLink aria-hidden="true" size={14} className="ml-1 inline align-baseline" />
    <span className="sr-only"> (opens in a new tab)</span>
  </a>;
}

function DirectContact() {
  const policies = usePolicyNotice();
  return <section role="status" className="space-y-4 rounded-2xl border border-[#C6A66B]/35 bg-[#0c1b2d] p-4">
    <Info className="text-[#E8CF99]" aria-hidden="true" />
    <h3 className="text-lg font-semibold leading-snug text-white">Online enquiries are temporarily unavailable</h3>
    <p>Contact our reservations team directly to check dates and pricing. These links won’t submit the form.</p>
    <div className="flex flex-wrap gap-2">
      <a className={gold + " flex-1"} href="tel:+917058434645"><Phone size={17} /> Call</a>
      <a className={button + " flex-1 bg-emerald-800 text-white hover:bg-emerald-700"} href="https://wa.me/917058434645?text=Hello%2C%20I%20would%20like%20to%20check%20availability%20at%20Lake%20N%20Trails."><MessageCircle size={17} /> WhatsApp</a>
    </div>
    <p className="text-center text-sm tabular-nums">{policies.phone}</p>
  </section>;
}

export default function Enquiry({ booking, onSaved, busy, setBusy }: Props) {
  const policies = usePolicyNotice();
  const input = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState<string | null>();
  const [adult, setAdult] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [code, setCode] = useState("");
  const [deadline, setDeadline] = useState(0);
  const [wait, setWait] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    fetch("/api/booking", { cache: "no-store" }).then(r => r.json())
      .then(data => {
        // Compare this page's policy snapshot with the live approval gate.
        setVersion(policies.digest === data.version ? policies.digest : null);
      }).catch(() => setVersion(null));
  }, [policies.digest]);
  useEffect(() => {
    if (!deadline || verified) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setWait(seconds);
      if (!seconds) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline, verified]);

  async function run(action: "verify" | "send" | "submit", channel = "email") {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await requestBooking(action, booking.email,
        action === "submit" ? { booking, consent, version, channel, adult, marketing } : action === "verify" ? { code } : { adult, version });
      setCode("");
      if (action === "send") {
        measure("requested");
        setSent(true);
        setWait(60);
        setDeadline(Date.now() + 60000);
        requestAnimationFrame(() => input.current?.focus());
      } else if (action === "verify") {
        setVerified(true);
        measure("verified");
      } else {
        onSaved(result);
        measure("booking");
        if (channel === "whatsapp" && result.status === "queued") measure("whatsapp");
        if (channel === "whatsapp" && result.status === "queued") window.location.assign(whatsappLink(booking, result.reference));
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      if (action === "submit" && detail.includes("Verification")) setVerified(false);
      setMessage(error instanceof TypeError || error instanceof SyntaxError ? "Connection interrupted. Retry with the same details." : detail);
    } finally {
      setBusy(false);
    }
  }

  const disabled = !adult || !version || busy || !verified || !consent;
  return (
    <div className="space-y-5 text-[15px] leading-relaxed text-slate-200">
      {version === undefined && <p role="status">Checking enquiry service…</p>}
      {version === null && <DirectContact />}
      <section className="space-y-4">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-white"><Mail size={20} className="text-[#E8CF99]" /> Email verification</h3>
        <p className="break-all text-base font-medium">{booking.email}</p>
        <label className={row}><input className={check} type="checkbox" required checked={adult} disabled={busy || !version} onChange={e => setAdult(e.target.checked)} />
          I am 18 or older and these are my contact details.</label>
        {verified ? <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300/30 bg-emerald-900/30 p-3 font-semibold text-emerald-200"><BadgeCheck size={21} /> Email verified</p> : (
          <div className="space-y-3">
            {sent && <>
              <label htmlFor="booking-code" className="block font-medium text-white">Six-digit verification code</label>
              <p id="code-help" className="text-sm">Check your inbox. Your code expires in five minutes.</p>
              <input ref={input} id="booking-code" aria-describedby="code-help" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                className="w-full rounded-xl border border-[#C6A66B]/60 bg-[#060e1d] py-3 pl-[0.35em] text-center text-2xl font-semibold tracking-[0.35em] tabular-nums text-white focus:border-[#E8CF99]"
                placeholder="······" disabled={busy} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))}
                onKeyDown={e => { if (e.key === "Enter" && code.length === 6 && adult) void run("verify"); }} />
              <button className={gold} disabled={busy || !adult || code.length !== 6} onClick={() => run("verify")}><ShieldCheck size={19} /> Verify OTP</button>
            </>}
            <button className={sent ? button + " border border-[#C6A66B]/50 text-[#E8CF99]" : gold}
              disabled={busy || !adult || !!wait || !version} onClick={() => run("send")}>
              <Mail size={18} />{sent ? "Resend OTP" : "Send OTP"}{wait ? " in " + wait + "s" : ""}
            </button>
          </div>
        )}
      </section>
      <div className="space-y-4 border-y border-white/10 py-5">
        <div className={row}>
          <input type="checkbox" required id="agreeTerms" className={check} aria-labelledby="agreement"
            checked={consent} disabled={busy || !version} onChange={e => setConsent(e.target.checked)} />
          <div id="agreement"><label htmlFor="agreeTerms" className="cursor-pointer">I agree to the </label>
            <PolicyLink slug="terms">Terms &amp; Conditions</PolicyLink> and{" "}
            <PolicyLink slug="cancellation">Cancellation &amp; Refund Policy</PolicyLink>.
          </div>
        </div>
        <label className={row}><input type="checkbox" checked={marketing} disabled={busy || !version} onChange={e => setMarketing(e.target.checked)} className={check} />
          <span>{policies.marketing} <span className="text-slate-300">(Optional)</span></span></label>
        <details className="rounded-xl bg-white/5 px-3 py-2.5 text-sm leading-relaxed">
          <summary className="cursor-pointer font-medium text-slate-100">Privacy &amp; marketing preferences</summary>
          <p className="mt-2">Read our <PolicyLink slug="privacy">Privacy Policy</PolicyLink>. You can{" "}
            <a className="text-[#E8CF99] hover:underline" href={"mailto:" + policies.email + "?subject=Stop%20marketing"}>withdraw marketing consent by email</a> at any time.</p>
        </details>
      </div>
      <p>{notice}</p>
      {message && <p role="alert" className="text-amber-200">{message}</p>}
      {busy && <p role="status">Processing…</p>}
      <div className="space-y-3">
        <button disabled={disabled} className={gold} onClick={() => run("submit")}>Submit Booking Enquiry</button>
        <button disabled={disabled} className={button + " bg-emerald-800 text-white enabled:hover:bg-emerald-700"} onClick={() => run("submit","whatsapp")}>
          <MessageCircle size={19} className="shrink-0" /> Send Booking Enquiry via WhatsApp
        </button>
        <p className="text-sm text-slate-300">Both options save your enquiry and request an email acknowledgement. For WhatsApp, review the draft and tap Send in the app.</p>
      </div>
    </div>
  );
}
