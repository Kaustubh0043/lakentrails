import { useState } from "react";
import type { Reservation } from "@/lib/management/records";
import { counted, heads, type Rules } from "@/lib/management/inventory";
import { resortToday } from "@/lib/booking";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";

export function shift(date:string,n:number) {return new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10)}
export function period(anchor:string,view:string){
  if(view==="Week"){
    const start=shift(anchor,-((new Date(anchor).getUTCDay()+6)%7));
    return {start,end:shift(start,6)};
  }
  const start=anchor.slice(0,7)+"-01";
  const next=new Date(start);
  next.setUTCMonth(next.getUTCMonth()+1);
  return {start,end:shift(next.toISOString().slice(0,10),-1)};
}
export function Calendar({rows,rules,view,start,end,navigate,manual}:{rows:Reservation[];rules?:Rules;view:string;start:string;end:string;
  navigate:(anchor:string,view:string)=>void;manual:()=>void}){
  const [selected,setSelected]=useState("");
  const [kind,setKind]=useState("All");
  const days=Array.from({length:1+(Date.parse(end)-Date.parse(start))/86400000},(_,i)=>shift(start,i));
  const date=days.includes(selected)?selected:days.includes(resortToday())?resortToday():start;
  const stays=rows.filter(r=>r.status==="Confirmed");
  const on=(d:string)=>stays.filter(r=>r.booking.checkIn<=d&&(!r.pricing.isStay||r.booking.checkOut>d)&&r.booking.checkOut>=d);
  const filtered=rows.filter(r=>r.status!=="Cancelled"&&(view==="List"||r.booking.checkIn<=date&&r.booking.checkOut>=date))
    .filter(r=>kind==="Arrivals"?r.booking.checkIn>=(view==="List"?start:date)&&r.booking.checkIn<=(view==="List"?end:date):
      kind==="Departures"?r.booking.checkOut>=(view==="List"?start:date)&&r.booking.checkOut<=(view==="List"?end:date):
      kind==="Confirmed"?r.status==="Confirmed":true).sort((a,b)=>a.booking.checkIn.localeCompare(b.booking.checkIn));
  return <>
    <div className="tools">
      <button onClick={()=>navigate(shift(start,-1),view)} aria-label="Previous period"><ChevronLeft/></button>
      <input aria-label="Calendar date" type="date" value={date} onChange={e=>{if(e.target.value){setSelected(e.target.value);navigate(e.target.value,view)}}}/>
      <button onClick={()=>navigate(shift(end,1),view)} aria-label="Next period"><ChevronRight/></button>
      {["Month","Week","List"].map(v=><button key={v} aria-pressed={view===v} onClick={()=>navigate(date,v)}>{v}</button>)}
      <button onClick={manual}><CalendarPlus/>New enquiry</button>
    </div>
    {!rules&&<p className="notice">Verify availability manually before confirming reservations.</p>}
    {view!=="List"&&<div className="month">
      {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><span key={d}>{d}</span>)}
      {days.map((d,i)=>{
        const visits=on(d),alloc=visits.flatMap(r=>r.allocation?[r.allocation]:[]);
        const guests=alloc.reduce((n,a)=>n+heads(a),0);
        const units=alloc.reduce((n,a)=>n+a.units.length,0);
        const count=rules?alloc.reduce((n,a)=>n+counted(a,rules),0):0;
        const block=rules?.blocks.find(b=>b.start<=d&&b.end>=d);
        return <button key={d} style={!i?{gridColumnStart:(new Date(d).getUTCDay()+6)%7+1}:undefined}
          aria-pressed={date===d} onClick={()=>setSelected(d)}><b>{Number(d.slice(-2))}</b>
          <span>{block?.blackout?"Closed":guests+" guests"}</span>
          {rules&&<small>{units} units · {count} counted</small>}
        </button>
      })}
    </div>}
    <div className="tools"><h2>{view==="List"?start+" – "+end:date}</h2>
    <select aria-label="Movement" value={kind} onChange={e=>setKind(e.target.value)}>{["All","Arrivals","Departures","Confirmed"].map(k=><option key={k}>{k}</option>)}</select></div>
    <p>Capacity · {rules?.overnight??"Unknown"} overnight · {rules?.day??"Unknown"} day visitors {rules?.shared&&" · "+(rules.combined??"Unknown")+" combined"} {rules&&`· ${rules.arrival} to ${rules.departure} IST`}</p>
    <div className="panels">{filtered.map(r=><section key={r.reference}><small>{r.status}</small><h3>{r.booking.name}</h3>
      <p>{r.booking.checkIn} — {r.booking.checkOut} · {r.pricing.duration}</p>
      <p>{r.pricing.guests} {r.allocation?.units.join(", ")}</p><p>{r.reference}</p></section>)}
    {!filtered.length&&<p>No matching visits.</p>}</div>
  </>;
}
