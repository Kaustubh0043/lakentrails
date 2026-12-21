import { useState } from "react";
import { statuses } from "@/lib/adminTypes";
import type { Sheet } from "@/lib/management/spreadsheet";
import { Download } from "lucide-react";

export function Reports({sheet,owner,query,filter}:{sheet:Sheet;owner:boolean;query:{filter:string;report:string;start:string;end:string};filter:(d:{report?:string;filter?:string})=>void}){
  const [message,set]=useState("");
  async function download(format:string){
    try{
      const res=await fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...query,action:"export",format})});
      if(!res.ok)throw new Error();
      const url=URL.createObjectURL(await res.blob()),a=document.createElement("a");
      a.href=url;a.download=query.report+"-"+query.start+"."+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      set("Download started. Keep exported records private.");
    }catch{set("Export unavailable. Check permissions or retry later.")}
  }
  return <>
    <div className="tools">
      <label>Report<select value={query.report} onChange={e=>filter({report:e.target.value})}>{["Enquiries","Bookings","Payments","Customers","Revenue"].map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Status<select value={query.filter} onChange={e=>filter({filter:e.target.value})}>{["All",...statuses].map(k=><option key={k}>{k}</option>)}</select></label>
      {owner&&["csv","xlsx"].map(k=><button key={k} onClick={()=>download(k)}><Download/>{k.toUpperCase()}</button>)}
    </div>
    <p>{sheet.length-1} results · {query.report==="Bookings"?"Visits overlapping the period": ["Payments","Revenue"].includes(query.report)?"By payment date":"By enquiry date"}</p>
    <p role="status">{message}</p>
    <div className="table" tabIndex={0} role="region" aria-label="Report results">
      <table><thead><tr>{sheet[0].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
      {sheet.slice(1).map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}
      </tbody></table>
    </div>
  </>
}
