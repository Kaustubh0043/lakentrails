import { useState } from "react";
import { formValues,type Run } from "./Inventory";
import type { Item } from "@/lib/management/offers";

function Editor({item,run,owner}:{item:Item;run:Run;owner:boolean}){
  const o=item.draft??item.live??item.history.find(h=>h.offer)?.offer;
  const [kind,setKind]=useState(o?.kind??"package");
  const event=kind==="event";
  const target={id:item.id,revision:item.revision};
  return <details className="box"><summary>{o?.title??"Create package or event"} · {item.draft?"Draft":item.live?"Published":item.revision?"Archived":"New"}</summary>
    <form onSubmit={e=>{
      e.preventDefault();const f=formValues(e.currentTarget);
      void run("draft",{...target,...f,kind,stay:f.stay==="stay",available:!!f.available,
        weekday:[Number(f.adult),Number(f.child)],weekend:[Number(f.weekendAdult),Number(f.weekendChild)]});
    }}>
      <div className="fields">
        <label>Listing<select disabled={!!o} value={kind} onChange={e=>setKind(e.target.value==="event"?"event":"package")}><option value="package">Package</option><option value="event">Event</option></select></label>
        <label>Title<input name="title" defaultValue={o?.title} required maxLength={100}/></label>
        {!event&&<label>Stay type<select name="stay" defaultValue={o?.stay?"stay":"day"}><option value="stay">Overnight</option><option value="day">Day visit</option></select></label>}
        {["start","end"].map(k=><label key={k}>{k} · IST<input name={k} type={event?"datetime-local":"date"} defaultValue={k==="start"?o?.start:o?.end} required={event} readOnly={event&&["christmas-2026","new-year-2027"].includes(item.id)}/></label>)}
      </div>
      <label>Description<textarea name="description" maxLength={1200} defaultValue={o?.description}/></label>
      <label>{event?"Schedule":"Inclusions"} · one per line<textarea name="inclusions" rows={5} maxLength={3000} defaultValue={o?.inclusions} required/></label>
      {event?<label>Pricing or contact instructions<textarea name="pricing" defaultValue={o?.pricing} maxLength={500} required/></label>:
        <div className="fields">{["adult","child","weekendAdult","weekendChild"].map((k,i)=><label key={k}>{i<2?"Weekday":"Weekend"} {i%2?"child":"adult"} ₹
          <input type="number" name={k} min={0} required defaultValue={i<2?o?.weekday[i]:o?.weekend[i-2]}/></label>)}</div>}
      <label className="check"><input type="checkbox" name="available" defaultChecked={o?.available}/>Available to guests</label>
      <button>Save draft</button>
    </form>
    {item.draft&&<section className="box">
      <small>Saved draft preview</small><h2>{item.draft.title}</h2>
      <p>{item.draft.available?"Available":"Unavailable"} · {item.draft.start} {item.draft.end}</p>
      <p>{item.draft.description}</p><p style={{whiteSpace:"pre-line"}}>{item.draft.inclusions}</p>
      <p>{event?item.draft.pricing:"Adult / child · Weekday ₹"+item.draft.weekday.join(" / ₹")+" · Weekend ₹"+item.draft.weekend.join(" / ₹")}</p>
      {owner&&<button onClick={()=>{if(confirm("Publish the saved preview to guests? Unsaved edits are excluded."))void run("publish",target)}}>Publish saved draft</button>}
    </section>}
    {owner&&item.live&&<button onClick={()=>{if(confirm("Archive this listing and discard its draft?"))void run("archive",target)}}>Archive</button>}
    {item.history.slice().reverse().map(h=><div className="tools" key={h.version}>
      <span>{h.action} · {new Date(h.at).toLocaleDateString()} · {h.actor}</span>
      {owner&&<button onClick={()=>{if(confirm("Restore the previously published version before this action?"))void run("rollback",{...target,version:h.version})}}>Restore v{h.version}</button>}
    </div>)}
  </details>
}
export default function Catalog({items,run,owner}:{items:Item[];run:Run;owner:boolean}){
  return <><p>Original celebration times are locked. Only owners can publish. Existing enquiries retain their original estimates.</p>
  {[{id:"",revision:0,history:[]},...items].map(item=><Editor key={item.id} item={item} run={run} owner={owner}/>)}</>
}
