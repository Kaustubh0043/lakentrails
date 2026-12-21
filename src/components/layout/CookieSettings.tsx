"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { Analytics } from "@vercel/analytics/react";
import VisitMetrics from "./VisitMetrics";

import {consentKey as key,consentCookie,eligibleBrowser} from "@/lib/management/metrics";
const essential = { analytics: false, maps: false };
type Choice = typeof essential;
const Settings = createContext({ maps: false, customize: () => {} });
export const useCookieSettings = () => useContext(Settings);

function focusFirstOption(input: HTMLInputElement | null) {
  input?.focus({ preventScroll: true });
}

function consentMarker(allow:boolean){
  try{
    document.cookie=consentCookie+"="+(allow?"v2":"")+"; Path=/; Secure; SameSite=Strict; Max-Age="+(allow?86400:0);
  }catch{ /* Block collection when storage is unavailable. */ }
}
function read(firstParty=false): Choice | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "null");
    if (stored?.version === 2 && (!firstParty || stored.firstParty===true) && typeof stored.maps === "boolean" && typeof stored.analytics === "boolean")
      return { analytics: stored.analytics, maps: stored.maps };
  } catch { /* A private browser may block storage. */ }
  return null;
}

export default function CookieSettings({ children, metrics }: { children: React.ReactNode; metrics?: boolean }) {
  const [choice, setChoice] = useState<Choice | null | undefined>();
  const [draft, setDraft] = useState<Choice | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const [eligible,setEligible]=useState(false);
  useEffect(() => {
    function sync() {
      const saved=read(metrics);
      setEligible(eligibleBrowser());
      consentMarker(saved?.analytics===true && !!metrics);
      setChoice(saved);
      setDraft(null);
    }
    sync();
    window.addEventListener("storage", syncPreferences);
    function syncPreferences(event: StorageEvent) {
      if (!event.key || event.key === key) sync();
    }
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", syncPreferences);
      window.removeEventListener("pageshow", sync);
    };
  }, [metrics]);

  function save(next: Choice) {
    if (!next.analytics) try { sessionStorage.removeItem("lnt-visit"); } catch {}
    try {
      localStorage.setItem(key, JSON.stringify({ ...next, firstParty:!!metrics, version: 2, savedAt: new Date().toISOString() }));
      consentMarker(next.analytics && !!metrics);
      setChoice(next);
      setUnavailable(false);
    } catch {
      consentMarker(false);
      setChoice(essential);
      setUnavailable(true);
    }
    setDraft(null);
  }
  const customize = () => setDraft(choice || essential);
  const action = "min-h-11 rounded-xl px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8CF99]";
  const decision = action + " bg-[#E8CF99] text-[#091425] hover:bg-[#f6dfae]";
  return (
    <Settings.Provider value={{ maps: !!choice?.maps, customize }}>
      {children}
      {eligible && choice?.analytics && <Analytics beforeSend={event => read(metrics)?.analytics && eligibleBrowser() && !new URL(event.url,location.origin).pathname.startsWith("/admin") ? {...event,url:event.url.split(/[?#]/)[0]} : null} />}
      {eligible && choice?.analytics && metrics && <VisitMetrics />}
      {(choice === null || draft || unavailable) && (
        <aside aria-label="Cookie preferences" data-lenis-prevent
          style={process.env.NODE_ENV === "development" ? { bottom: "max(68px, env(safe-area-inset-bottom))" } : undefined}
          className="fixed z-[10000] inset-x-3 mx-auto bottom-[max(12px,env(safe-area-inset-bottom))] max-h-[80dvh] overflow-auto max-w-xl rounded-3xl overscroll-contain border border-[#C6A66B]/55 bg-[#091425] text-slate-100 p-5 sm:p-7 shadow-2xl space-y-4 text-[15px] leading-relaxed">
          <h2 className="flex items-center gap-3 font-serif text-2xl sm:text-3xl font-semibold text-[#E8CF99]"><Cookie size={23} strokeWidth={1.6} aria-hidden="true" />Your privacy matters</h2>
          {unavailable && <p>We could not save your choices. Optional services are off. <button className="underline" onClick={() => setUnavailable(false)}>Dismiss</button></p>}
          {!unavailable || draft ? <>
            <p className="text-slate-200">We use essential storage for bookings and security. With your permission, we can also measure site visits{metrics?" and anonymous activity such as verification and enquiry counts":""} and show interactive maps. Change your choices anytime in Cookie Settings. <a className="text-[#E8CF99] underline underline-offset-4" href="/legal/cookies" target="_blank" rel="noopener">Cookie Policy</a></p>
            {draft && (["analytics","maps"] as const).map(name =>
              <label key={name} className="flex cursor-pointer gap-3 items-center rounded-xl bg-white/5 px-4 min-h-12">
                <input type="checkbox" ref={name === "analytics" ? focusFirstOption : undefined} checked={draft[name]} className="size-5 accent-[#C6A66B]"
                  onChange={e => setDraft({ ...draft, [name]: e.target.checked })} />
                {name === "analytics" ? "Website analytics" : "Interactive maps"}
              </label>)}
            <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1.6fr] gap-3">
              <button className={decision} onClick={() => save({ analytics: true, maps: true })}>Accept All</button>
              <button className={decision} onClick={() => save(essential)}>Reject All</button>
              <button className={action + " col-span-2 sm:col-span-1 border border-[#C6A66B]/60 text-[#E8CF99] hover:bg-white/10"} onClick={draft ? () => save(draft) : customize}>{draft ? "Save choices" : "Customize preferences"}</button>
            </div>
          </> : null}
        </aside>
      )}
    </Settings.Provider>
  );
}

export function SettingsButton() {
  const { customize } = useCookieSettings();
  return <button className="text-left cursor-pointer hover:text-[#E8CF99]" onClick={customize}>Cookie Settings</button>;
}
