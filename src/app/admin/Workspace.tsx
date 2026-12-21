import { useEffect,useState } from "react";
import { BarChart3,CalendarDays,CalendarPlus,Warehouse,RefreshCw,type LucideIcon } from "lucide-react";
import { resortToday } from "@/lib/booking";
import type { Action, Role } from "@/lib/management/permissions";
import { request } from "./request";
import {windowFor,retentionDays} from "@/lib/management/window";
import bundle from "@/lib/bookingPolicies.json";
import Metrics from "./Metrics";
import { Calendar, period,shift } from "./Calendar";
import { Inventory, Manual, type Run } from "./Inventory";
import { Wallet,Users,Star,BookOpen,FileSpreadsheet,Inbox as InboxIcon,Settings2 } from "lucide-react";
import { Finance } from "./Finance";
import Customers from "./Customers";
import { Reviews } from "./Reviews";
import Catalog from "./Catalog";
import { Reports } from "./Reports";
import Settings from "./Settings";
import Inbox from "./Inbox";
export const modules:[Action,string,LucideIcon][]=[
  ["analytics","Web analytics",BarChart3],["calendar","Calendar",CalendarDays],["manual","New enquiry",CalendarPlus],
  ["inventory","Inventory",Warehouse],
  ["payments","Payments",Wallet],["customers","Customers",Users],["reviews","Reviews",Star],
  ["catalog","Packages & events",BookOpen],["reports","Reports",FileSpreadsheet],
  ["inbox","Notifications",InboxIcon],["settings","Settings",Settings2],
];
export function Workspace({area,role,go}:{area:string;role:Role;go:(id:string)=>void}){
  const limit=windowFor(retentionDays(bundle)||30);
  const metrics=area==="analytics";
  const [query,set]=useState({...(metrics?windowFor(Math.min(7,retentionDays(bundle)||30)):period(resortToday(),"Month")),view:"Month",refresh:0,customerPage:1,search:"",due:false,reviewPage:1,filter:"All",report:"Enquiries",inboxPage:1,unread:false});
  const [result,load]=useState<Awaited<ReturnType<typeof request>>>(null);
  const [error,fail]=useState("");
  const [message,notify]=useState("");
  const [busy,lock]=useState(false);
  function refresh(fields:Partial<typeof query>={}){
    load(null);fail("");set(q=>({...q,...fields,refresh:q.refresh+1}));
  }
  useEffect(()=>{
    const c=new AbortController();
    request(area,area==="manual"?{options:true}:query,c.signal).then(res=>{if(!c.signal.aborted)load(res)}).catch(err=>{if(!c.signal.aborted)fail(err.message)});
    return ()=>c.abort();
  },[query,area]);
  function preset(view:string){
    const end=resortToday();
    if(!metrics&&view==="Month")return period(end,"Month");
    const start=view==="Today"?end:view==="Week"?shift(end,-6):end.slice(0,7)+"-01";
    return {start:metrics&&start<limit.start?limit.start:start,end};
  }
  const run:Run=async(action,data)=>{
    if(busy)return;
    lock(true);fail("");notify("");
    try{
      const response=await request(action,data);
      notify(response.message??"Changes saved.");
      if(area==="manual")go("list");else refresh();
    }catch(err){fail(err instanceof Error?err.message:"Request failed. Refresh to retry.")}
    finally{lock(false);window.scrollTo(0,0)}
  };
  return <div className="module">
    <header><div><small>{role} · Lake N Trails</small><h1>{modules.find(m=>m[0]===area)?.[1]}</h1></div>
      {area!=="manual"&&<button onClick={()=>refresh()} aria-label="Refresh"><RefreshCw/></button>}</header>
    {!(area==="analytics"&&result&&!result.enabled&&!result.since&&!result.rows.length)&&["analytics","payments","reports"].includes(area)&&<div className="tools">
      {["Today","Week","Month"].map(v=><button key={v} onClick={()=>refresh(preset(v))}>{v}</button>)}
      <form className="tools" key={query.refresh} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);refresh({start:String(f.get("start")),end:String(f.get("end"))})}}>
        <input required type="date" aria-label="Start" name="start" min={metrics?limit.start:undefined} max={metrics?limit.end:undefined} defaultValue={query.start}/><input required type="date" name="end" aria-label="End" defaultValue={query.end}/><button>Apply dates</button>
      </form>
    </div>}
    {error&&<p role="alert">{error}</p>}
    <div role="status">{busy?"Saving…":message}</div>
    <fieldset disabled={busy} key={query.refresh}>
      {!result?!error&&<div className="skeleton" aria-label="Loading"/>:<>
        {area==="manual"&&<Manual run={run} offers={result.offers}/>}
        {area==="analytics"&&<Metrics {...result} start={query.start} end={query.end}/>}
        {area==="calendar"&&<Calendar {...result} {...query} navigate={(date,v)=>refresh({...period(date,v),view:v})} manual={()=>go("manual")}/>}
        {area==="inventory"&&<Inventory {...result} run={run}/>}
        {area==="payments"&&<Finance {...result} {...query} run={run}/>}
        {area==="customers"&&<Customers {...result} {...query} page={query.customerPage} owner={role==="Owner"} run={run} filter={(customerPage,search,due)=>refresh({customerPage,search,due})}/>}
        {area==="reviews"&&<Reviews {...result} page={query.reviewPage} turn={reviewPage=>refresh({reviewPage})} run={run}/>}
        {area==="catalog"&&<Catalog {...result} owner={role==="Owner"} run={run}/>}
        {area==="reports"&&<Reports {...result} owner={role==="Owner"} query={query} filter={refresh}/>}
        {area==="settings"&&<Settings {...result} run={run}/>}
        {area==="inbox"&&<Inbox {...result} page={query.inboxPage} only={query.unread} turn={(inboxPage,unread)=>refresh({inboxPage,unread})} run={run}/>}
      </>}
    </fieldset>
  </div>;
}
