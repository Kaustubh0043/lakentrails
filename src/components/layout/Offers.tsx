"use client";
import { createContext,useContext,useEffect,useState } from "react";
import type { Offer } from "@/lib/management/offers";
import type { CelebrationEvent } from "@/lib/celebrations";
export function managedEvent(e:CelebrationEvent|undefined, offers:Offer[]) {
  const o=offers.find(x=>x.id===e?.id&&x.version!==0);
  if(!e||!o)return e;
  if(!o.available)return undefined;
  return {...e,title:o.title,description:o.description,pricing:undefined,pricingNote:o.pricing,
    schedule:[{heading:"Programme",items:o.inclusions.split("\n")}]};
}

const Offers=createContext<Offer[]>([]);
export const useOffers=()=>useContext(Offers);
export function OffersProvider({children}:{children:React.ReactNode}){
  const [offers,set]=useState<Offer[]>([]);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/offers",{signal:controller.signal,cache:"no-store"}).then(async r=>{if(r.ok)set(await r.json())}).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  return <Offers.Provider value={offers}>{children}</Offers.Provider>;
}
export function PublishedOffers({kind}:{kind:Offer["kind"]}){
  const all=useOffers();
  const [now]=useState(()=>Date.now());
  const rows=all.filter(o=>o.kind===kind&&o.available&&o.version>0&&!["christmas-2026","new-year-2027"].includes(o.id)&&
    (!o.end||Date.parse(o.end+(kind==="event"?":00+05:30":"T23:59:59+05:30"))>=now));
  if(!rows.length)return null;
  return <div className="mx-auto grid w-full max-w-5xl gap-5 px-5 py-8 md:grid-cols-2">
    {rows.map(o=><article key={o.id} className="rounded-2xl border border-[#e8cf9944] bg-[#071425] p-6">
      <h2 className="font-serif text-3xl text-[#e8cf99]">{o.title}</h2>
      {o.start&&<p>{o.start.replace("T"," ")} – {o.end.replace("T"," ")} IST</p>}
      <p className="my-3">{o.description}</p><p className="whitespace-pre-line">{o.inclusions}</p>
      {kind==="event"?<><p className="my-4 whitespace-pre-line text-[#ecd19b]">{o.pricing}</p><a href={"/contact"}>Contact the resort</a></>:
       <><p className="my-4">Adult / child (5–12) per {o.stay?"night":"visit"} · Weekdays ₹{o.weekday.join(" / ₹")} · Weekends ₹{o.weekend.join(" / ₹")}</p>
       <a href={"/book?experience="+encodeURIComponent(o.id)} className="text-[#ecd19b]">Enquire about this package</a></>}
    </article>)}
  </div>;
}
