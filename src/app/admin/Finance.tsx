import { useState } from "react";
import type { Reservation } from "@/lib/management/records";
import { resortToday,rupees } from "@/lib/booking";
import { formValues,type Run } from "./Inventory";
export function Finance({rows,start,end,run}:{rows:Reservation[];start:string;end:string;run:Run}){
  const [key]=useState(()=>crypto.randomUUID());
  const [term,setTerm]=useState("");
  const active=rows.filter(r=>r.status==="Confirmed");
  const payments=rows.flatMap(r=>r.payments).filter(p=>p.date>=start&&p.date<=end);
  const value=active.reduce((n,r)=>n+(r.value??0),0);
  const owed=active.reduce((n,r)=>n+(r.value??0)-r.received,0);
  const net=payments.reduce((n,p)=>n+p.amount,0);
  const [selected,setSelected]=useState("");
  return <>
    <div className="stats">{[["Confirmed value",value],["Outstanding",owed],["Net receipts · period",net]].map(([label,n])=><div key={label}><strong>{rupees(Number(n))}</strong>{label}</div>)}</div>
    <p>Confirmed value and balances include all current confirmations. Receipts use payment dates and include refunds. Record completed transactions only.</p>
    <input type="search" placeholder="Name or reference" aria-label="Find payment record" value={term} onChange={e=>setTerm(e.target.value)}/>
    {rows.filter(r=>(r.reference+r.booking.name).toLowerCase().includes(term.toLowerCase())).map(r=>
      <details key={r.reference} className="box" open={selected===r.reference} onToggle={e=>{if(e.currentTarget.open)setSelected(r.reference)}}>
        <summary>{r.booking.name} · {r.booking.checkIn} · {r.status==="Cancelled"?"Cancelled":r.received===r.value?"Paid":rupees((r.value??0)-r.received)+" due"}</summary>
        <p>{r.reference}</p><p>Value {rupees(r.value??0)} · Received {rupees(r.received)}</p>
        {r.payments.map(p=><p key={p.key}>{p.date} · {p.method} · {p.reference} · {rupees(p.amount)} · {p.actor}</p>)}
        {r.status==="Confirmed"&&<form onSubmit={e=>{e.preventDefault();const f=formValues(e.currentTarget);void run("payment",{...f,target:r.reference,key,refund:f.type==="Refund"})}}>
          <div className="fields">
            <label>Entry<select name="type"><option>Advance</option><option>Settlement</option><option>Refund</option></select></label>
            <label>Amount ₹<input required type="number" min=".01" step=".01" name="amount"/></label>
            <label>Method<select name="method">{["Cash","UPI","Bank transfer","Card terminal","Other"].map(m=><option key={m}>{m}</option>)}</select></label>
            <label>Date<input type="date" name="date" defaultValue={resortToday()} max={resortToday()} required/></label>
            <label>Receipt ID · no card data<input name="reference" maxLength={60} required/></label>
          </div>
          <button>Record transaction</button>
        </form>}
      </details>)}
    {!rows.length&&<p className="notice">No confirmed bookings or receipts for this period.</p>}
  </>;
}
