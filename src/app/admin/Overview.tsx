import { useState, useEffect } from "react";
import { ArrowUpRight, CalendarCheck, Clock3, Inbox, Mail, RefreshCw, ShieldAlert } from "lucide-react";
import { resortToday } from "@/lib/booking";
import { statuses, type Result } from "@/lib/adminTypes";
import { permits, type Role } from "@/lib/management/permissions";
import type { Reservation } from "@/lib/management/records";
import { request } from "./request";
import { shift } from "./Calendar";
import { Bars } from "./Metrics";

const money = new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", minimumFractionDigits:0 });
const cards = [
  ["Total","All enquiries",Inbox], ["New","New enquiries",Mail],
  ["Pending","Pending",Clock3], ["Confirmed","Confirmed bookings",CalendarCheck]
] as const;
type Props = {result?:Result;role:Role;busy:boolean;error:string;refresh:()=>void;go:(id:string)=>void;filter:(id:string)=>void};

function useRows(action:string,start:string,end:string,enabled=true){
  const [rows,set]=useState<Reservation[] | null>();
  useEffect(()=>{
    if(!enabled)return;
    const c=new AbortController();
    request(action,{start,end},c.signal).then(data=>{
      if(!c.signal.aborted)set(data.rows);
    }).catch(()=>{if(!c.signal.aborted)set(null)});
    return ()=>c.abort();
  },[action,start,end,enabled]);
  return rows;
}

function Summary({role,go,result,filter}:Props){
  const today=resortToday(), start=today.slice(0,7)+"-01";
  const finance=permits(role,"payments");
  const ledger=useRows("payments",start,today,finance);
  const calendar=useRows("calendar",today,shift(today,6));
  const arrivals=calendar?.filter(r=>r.status==="Confirmed"&&r.booking.checkIn>=today)
    .sort((a,b)=>a.booking.checkIn.localeCompare(b.booking.checkIn));
  const active=ledger?.filter(r=>r.status==="Confirmed")??[];
  const value=active.reduce((total,r)=>total+(r.value??0),0);
  const due=value-active.reduce((total,r)=>total+r.received,0);
  const transactions=ledger?.flatMap(r=>r.payments).filter(p=>p.date>=start&&p.date<=today)??[];
  const net=transactions.reduce((total,p)=>total+p.amount,0);
  return <>
    {!result?.inventoryReady&&<div className="guard"><ShieldAlert/><div><strong>Manual availability checks</strong><p>Capacity is unknown. Confirm availability with the resort before reserving.</p></div>
      {role==="Owner"&&<button onClick={()=>go("inventory")}>Review inventory</button>}</div>}
    <div className="tiles">{cards.map(([key,label,Icon])=><button key={key} onClick={()=>filter(key)}>
      <Icon/><strong>{result?.stats[key]}</strong>{label}
    </button>)}</div>
    {finance&&<section className="surface">
      <header><h2>Revenue & payments</h2><button onClick={()=>go("payments")}>Payments <ArrowUpRight/></button></header>
      {ledger===null?<p role="alert">Financial summary unavailable. Refresh or open Payments.</p>:!ledger?<div className="loadingRows"/>:
        <div className="ledger">{[
          ["Net receipts",net,transactions.length+(transactions.length===1?" transaction":" transactions")+" this month · refunds deducted"],
          ["Confirmed value",value,"All current confirmations"],
          ["Outstanding",due,"Balance across confirmed bookings"]
        ].map(([label,n,caption])=><div key={label}>{label}<strong>{money.format(Number(n))}</strong><p>{caption}</p></div>)}</div>}
    </section>}
    <div className="splitView">
      <section className="surface"><header><h2>Upcoming arrivals {arrivals&&<em>{arrivals.length}</em>}</h2><button onClick={()=>go("calendar")}>Calendar <ArrowUpRight/></button></header>
        <p>Confirmed check-ins · today and the next six days</p>
        {calendar===null?<p role="alert">Arrivals unavailable. Refresh to retry.</p>:!arrivals?<div className="loadingRows"/>:
          !arrivals.length?<div className="quiet">No confirmed arrivals in this window.</div>:
          arrivals.slice(0,5).map(r=><div className="arrival" key={r.reference}><time>{new Date(r.booking.checkIn).toLocaleDateString("en-IN",{day:"numeric",month:"short",timeZone:"Asia/Kolkata"})}</time>
            <div><b>{r.booking.name}</b><p>{r.pricing.packageName} · {r.pricing.guests}</p></div></div>)}
      </section>
      <section className="surface"><header><h2>Enquiry status</h2><button onClick={()=>go("list")}>Enquiries <ArrowUpRight/></button></header>
        {result?.stats.Total?<Bars values={Object.fromEntries(statuses.map(k=>[k,result.stats[k]]))}/>:<div className="quiet">New enquiries will appear here when received.</div>}
      </section>
    </div>
  </>;
}

export default function Overview(props:Props){
  return <div className="summaryView">
    <header><div><small>{new Date(resortToday()).toLocaleDateString("en-IN",{dateStyle:"full",timeZone:"Asia/Kolkata"})} · IST</small><h1>Business overview</h1></div>
      <button aria-label="Refresh overview" title="Refresh overview" onClick={props.refresh}><RefreshCw/></button></header>
    {props.busy?<div className="skeleton" role="status" aria-label="Loading overview"/>:props.error?<p role="alert">{props.error}</p>:<Summary {...props}/>}
  </div>;
}
