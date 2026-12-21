import type { Run } from "./Inventory";
type Item={reference:string;name:string;at:string;seen?:string;delivery:{recipient:string;state:string;canCheck:boolean}[]};
export default function Inbox({items,page,more,unread,only,turn,run}:{items:Item[];page:number;more:boolean;unread:number;only:boolean;turn:(p:number,only:boolean)=>void;run:Run}){
  return <>
    <div className="tools"><button aria-pressed={only} onClick={()=>turn(1,!only)}>Unread · {unread}</button><p>Queued means accepted, delivery requires a provider check.</p></div>
    {!items.length&&<p>No notifications in this view.</p>}
    {items.map(r=><section className="box" key={r.reference}>
      <small>{r.seen?"Read":"Unread"} · {new Date(r.at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</small>
      <h3>{r.name}</h3><p>{r.reference}</p>
      {r.delivery.map(d=><div className="tools" key={d.recipient}>
        {d.recipient} · {d.state}
        {d.canCheck&&<button onClick={()=>void run("delivery",{reference:r.reference,recipient:d.recipient})}>Check delivery</button>}
        {d.state==="unconfirmed"&&<button onClick={()=>void run("retry",{reference:r.reference,recipient:d.recipient})}>Retry notification</button>}
      </div>)}
      {!r.seen&&<button onClick={()=>void run("read",{reference:r.reference})}>Mark read</button>}
    </section>)}
    <div className="pager"><button disabled={page===1} onClick={()=>turn(page-1,only)}>Previous</button>{page}<button disabled={!more} onClick={()=>turn(page+1,only)}>Next</button></div>
  </>
}
