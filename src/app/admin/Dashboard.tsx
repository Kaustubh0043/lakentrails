"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, CalendarCheck, CheckCircle2, ChevronRight, Clock3, Inbox, LayoutDashboard, LogOut, Mail, MessageCircle, Phone, RefreshCw, Search, X } from "lucide-react";
import { pageSize, statuses, type Entry, type Result } from "@/lib/adminTypes";
import { rupees } from "@/lib/booking";
import { permits,type Role } from "@/lib/management/permissions";
import { modules,Workspace } from "./Workspace";
import { splitUnits } from "./Inventory";
import Overview from "./Overview";
import { PanelLeft, Bell, ExternalLink } from "lucide-react";
import { request } from "./request";

const cards = [
  ["Total", "Total enquiries", Inbox], ["New", "New enquiries", Mail],
  ["Confirmed", "Confirmed bookings", CalendarCheck], ["Pending", "Pending enquiries", Clock3],
] as const;
const date = (value: string, time = false) => new Date(value).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: time ? "short" : undefined,
});
const price = (row: Entry) => row.pricing.total == null ? "On request" : rupees(row.pricing.total);
const initial = { page: 1, status: "All", search: "", sort: "newest" };

function Details({ entry, close, saved, role }: { role: Role; entry: Entry; close: () => void; saved: () => void }) {
  const [selection,setSelection]=useState<string>(entry.status);
  const [review,setReview]=useState<{warnings:string[];warningToken:string}|null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { booking: b, pricing: p } = entry;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby="guest" onCancel={close}>
    <header><small>Enquiry details</small><button aria-label="Close details" onClick={close}><X /></button></header>
    <article>
      <h2 id="guest">{b.name}</h2>
      <p>{entry.reference}</p>
      <p>{date(entry.acceptedAt, true)} IST · {entry.channel}</p>
      <div className="contact">
        <a href={"tel:" + b.phone}><Phone />{b.phone}</a>
        <a href={"mailto:" + b.email}><Mail />{b.email}</a>
        <a href={"https://wa.me/" + b.phone.replace(/\D/g, "")} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a>
      </div>
      <section>
        <h3>{p.packageName}</h3>
        <p>{date(b.checkIn)}{p.isStay && " – " + date(b.checkOut)} · {p.duration}</p>
        <p>{p.guests}</p>
        {b.notes && <p>Guest requests · {b.notes}</p>}
        <details><summary>Estimated price · {price(entry)}</summary>
          {p.lines.map((line, i) => <p key={i}>{line}</p>)}
        </details>
      </section>
      <form onChange={event=>{
        if(event.target.name!=="acknowledge")setReview(null);
      }} onSubmit={async event => {
        event.preventDefault();
        if (busy) return;
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError("");
        try {
          const result=await request("update", { ...fields, approved:!!fields.approved,exclusive:!!fields.exclusive,
            acknowledge:fields.acknowledge==="on",warningToken:review?.warningToken,
            units:splitUnits(String(fields.units??"")),value:Number(fields.value),adults:Number(fields.adults),children:Number(fields.children),infants:Number(fields.infants),reference: entry.reference, revision: entry.revision });
          if(result.warningToken){
            setReview(result);
            setBusy(false);
            return;
          }
          saved();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not save changes.");
          setBusy(false);
        }
      }}>
        <label>Status<select name="status" value={selection} onChange={e=>setSelection(e.target.value)}>{statuses.map(s => <option disabled={role==="Staff" && (["Confirmed","Cancelled"].includes(s)||["Confirmed","Cancelled"].includes(entry.status))} key={s}>{s}</option>)}</select></label>
        {selection==="Confirmed" && entry.status!==selection && <>
          <label>Agreed booking value (₹)<input name="value" required min={0} type="number" defaultValue={p.total??""}/></label>
          {p.isStay&&<label>Unit codes · required when unit limits apply<input name="units" placeholder="T1, R1"/></label>}
          {b.guests?.isLargeEvent&&["adults","children","infants"].map(k=><label key={k}>{k}<input required name={k} type="number" min={0}/></label>)}
          <label className="check"><input type="checkbox" name="exclusive"/>Exclusive resort use</label>
          {role==="Owner"&&<label className="check"><input type="checkbox" name="approved"/>Approve large group</label>}
        </>}
        <label>Internal note<textarea name="note" rows={3} maxLength={1500} placeholder="Visible only to administrators" /></label>
        {review&&<div className="notice" key={review.warningToken} role="alert">
          <strong>Check availability before confirming</strong>
          {review.warnings.map(w=><p key={w}>{w}</p>)}
          <label className="check"><input required type="checkbox" name="acknowledge"/>I checked availability with the resort and accept these warnings.</label>
        </div>}
        {error && <p role="alert">{error}</p>}
        <button className="gold" disabled={busy}><CheckCircle2 />{busy ? "Saving…" : review ? "Confirm reservation" : "Save changes"}</button>
      </form>
      <section><h3>Activity history</h3>
        {entry.history.slice().reverse().map((item, i) => <div className="change" key={i}>
          <p>{date(item.at, true)} IST · {item.actor}</p>
          {item.from !== item.to && <strong>{item.from} → {item.to}</strong>}
          {item.note && <div>{item.note}</div>}
          {item.acknowledged?.length&&<p>Availability acknowledged · {item.acknowledged.join(" ")}</p>}
        </div>)}
        <p>New enquiry · {date(entry.acceptedAt, true)} IST</p>
      </section>
    </article>
  </dialog>;
}

export default function Dashboard({role,email}:{role:Role;email:string}) {
  const [area,setArea]=useState("overview");
  const [collapsed,collapse]=useState(false);
  const [open,toggle]=useState(false);
  function go(id:string){
    toggle(false);
    if(id==="list") filter("All");
    else {
      if(id==="overview") update(initial);
      setArea(id);
    }
    window.scrollTo(0,0);
  }
  const [query, setQuery] = useState(initial);
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<Result>();
  const [entry, setEntry] = useState<Entry>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    request("list", query, controller.signal).then((data: Result) => {
      if (controller.signal.aborted) return;
      if (query.page > 1 && !data.rows.length) {
        setQuery({ ...query, page: query.page - 1 });
        return;
      }
      setResult(data);
      setBusy(false);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setError("Could not load enquiries. Refresh to retry.");
      setBusy(false);
    });
    return () => controller.abort();
  }, [query]);
  function update(fields: Partial<typeof initial>, message = "") {
    setError("");
    setMessage(message);
    setBusy(true);
    setQuery({ ...query, page: 1, ...fields });
  }
  function filter(status: string) {
    toggle(false);
    setArea("list");
    setSearch("");
    update({ search: "", status: status === "Total" ? "All" : status });
  }
  return <div className={`desk ${collapsed?"compact":""} ${open?"expanded":""}`}>
    <aside>
      <div className="brand"><Image src="/images/logo.webp" alt="" width={46} height={46} /><div>Lake N Trails<small>Resort management</small></div></div>
      <button className="collapse" aria-label="Toggle navigation" aria-expanded={!collapsed} onClick={()=>collapse(!collapsed)}><PanelLeft/></button>
      <button className="mobileMenu" aria-label="Menu" aria-expanded={open} onClick={()=>toggle(!open)}><PanelLeft/></button>
      <nav aria-label="Management">
        {[
          ["Overview","overview","analytics"],
          ["Reservations","list","manual","calendar","inventory"],
          ["Business","payments","customers","reports"],
          ["Marketing","catalog","reviews"],
          ["Administration","inbox","settings"],
        ].map(([group,...ids])=>{
          const links=ids.flatMap<readonly [string,string,typeof Inbox]>(id=>{
            if(id==="overview")return [[id,"Business overview",LayoutDashboard] as const];
            if(id==="list")return [[id,"Enquiries",Inbox] as const];
            return modules.filter(([key])=>key===id&&permits(role,key));
          });
          return links.length>0&&<section key={group}><small>{group}</small>
            {links.map(([id,name,Icon])=><button key={id} title={name} aria-label={name} aria-current={area===id?"page":undefined} aria-pressed={area===id} onClick={()=>go(id)}><Icon/><span>{name}</span></button>)}
          </section>;
        })}
      </nav>
      <button className="logout" aria-label="Sign out" onClick={async () => {
        try { await request("logout"); location.replace("/admin/login"); }
        catch { setArea("list"); setError("Sign out failed. Please retry."); }
      }}><LogOut /> Sign out</button>
    </aside>
    <div className="workspace">
      <div className="mast">
        <a href="/" target="_blank" rel="noreferrer" aria-label="View website in a new tab"><ExternalLink/> View website</a>
        <button aria-label="Open notifications" title="Notifications" onClick={()=>go("inbox")}><Bell/></button>
        <div className="profile"><b>{email[0].toUpperCase()}</b><div><strong title={email}>{email.split("@")[0]}</strong><span>{role}</span></div></div>
      </div>
      {area==="overview"?<Overview result={result} role={role} busy={busy} error={error} refresh={()=>update(initial)} go={go} filter={filter}/>:
      area!=="list"?<Workspace key={area} area={area} role={role} go={go}/>:<>
      {result&&!result.inventoryReady&&<p className="notice">Capacity unknown. Check availability with the resort before confirming.</p>}
      <header><div><small>Reservations</small><h1>Enquiries</h1></div>
        <button onClick={() => update(query)} aria-label="Refresh enquiries"><RefreshCw /> <span>Refresh</span></button>
      </header>
      <div className="stats">
        {cards.map(([key, label, Icon]) => <button key={key} onClick={() => filter(key)}>
          <Icon /><strong>{result?.stats[key] ?? "—"}</strong>{label}
        </button>)}
      </div>
      <section className="records" aria-busy={busy}>
        <header><h2>{query.status} enquiries</h2>
          <form onSubmit={e => { e.preventDefault(); update({ search: search.trim() }); }}>
            <input type="search" aria-label="Search enquiries" title="Search by guest, email, phone or reference" placeholder="Search enquiries" maxLength={100}
              value={search} onChange={e => setSearch(e.target.value)} />
            <button aria-label="Search"><Search /></button>
          </form>
          <select aria-label="Filter by status" value={query.status} onChange={e=>filter(e.target.value)}>{["All",...statuses].map(s=><option key={s}>{s}</option>)}</select>
          <select aria-label="Sort enquiries" value={query.sort} onChange={e => update({ sort: e.target.value })}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="arrival">Arrival date</option>
          </select>
        </header>
        {error && <p role="alert">{error}</p>}
        <div role="status">{busy ? "Loading enquiries…" : message}</div>
        {!busy && !error && result && <>
          {!result.count ? <p>No enquiries match this view.</p> : <>
            <div className="line headings"><span>Guest / Received</span><span>Package / Arrival</span><span>Estimate</span><span>Status</span></div>
            {result.rows.map(row => <button className="line record" key={row.reference} onClick={() => setEntry(row)}>
              <span><b>{row.booking.name}</b>{date(row.acceptedAt)}</span>
              <span><b>{row.pricing.packageName}</b>{date(row.booking.checkIn)}</span>
              <strong>{price(row)}</strong>
              <span className="badge" data-status={row.status}>{row.status}</span><ChevronRight />
            </button>)}
          </>}
          <div className="pager">{result.count} results · Page {query.page} of {Math.max(1, Math.ceil(result.count / pageSize))}
            <button disabled={query.page <= 1} aria-label="Previous page" onClick={() => update({ page: query.page - 1 })}><ArrowLeft /></button>
            <button disabled={query.page * pageSize >= result.count} aria-label="Next page" onClick={() => update({ page: query.page + 1 })}><ArrowRight /></button>
          </div>
        </>}
      </section></>}
    </div>
    {entry && <Details role={role} entry={entry} close={() => setEntry(undefined)} saved={() => {
      setEntry(undefined);
      update(query, "Changes saved.");
    }} />}
  </div>;
}
