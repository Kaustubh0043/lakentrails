import { rate } from "@/lib/management/window";
import { signals } from "@/lib/management/metrics";

import { ChartNoAxesCombined } from "lucide-react";

type Hit = { day:string; signal:string; page:string; source:string; device:string; count:number };
export function Bars({ values }: { values:Record<string,number> }) {
  if(!Object.keys(values).length)return <p className="quiet">No recorded activity for this breakdown.</p>;
  const max=Math.max(1,...Object.values(values));
  return <div className="bars">{Object.entries(values).map(([name,n])=><div key={name}>
    <span>{name}</span><meter value={n} max={max} aria-label={name}/><b>{n.toLocaleString("en-IN")}</b>
  </div>)}</div>;
}
export default function Metrics({ rows, enabled, previous, since, start, end,days }: {rows:Hit[]; enabled:boolean;previous?:Hit[]|null;since?:string;start:string;end:string;days:number}) {
  function sum(key:keyof Hit,signal:string) {
    const counts:Record<string,number>={};
    for (const row of rows) if(row.signal===signal) counts[row[key]]=(counts[row[key]]??0)+row.count;
    return Object.fromEntries(Object.entries(counts).sort(([a,x],[b,y])=>key==="day"?a.localeCompare(b):y-x));
  }
  const totals=signals.map(s=>rows.filter(r=>r.signal===s).reduce((n,r)=>n+r.count,0));
  const prior=previous?signals.map(s=>previous.filter(r=>r.signal===s).reduce((n,r)=>n+r.count,0)):null;
  const names=["Page views","Estimated visits","WhatsApp clicks","OTP completions","Enquiries","TrailMate replies","OTP requests"];
  if(!enabled&&!rows.length)return <section className="surface unavailable">
    <ChartNoAxesCombined/><div><h2>Website analytics is off</h2>
    <p>Traffic and conversions are unavailable. Collection requires published notices, the owner switch and visitor consent. Vercel data is displayed separately in Vercel.</p></div>
  </section>;
  if(enabled&&since&&end<since&&!rows.length)return <div className="quiet">No coverage for these dates. Collection began on {since}.</div>;
  const views=Object.entries(sum("day","view"));
  const peak=Math.max(1,...views.map(([,n])=>n));
  return <>
    {!enabled&&<p className="notice">Collection paused. Only previously recorded activity is shown.</p>}
    <p>{start} – {end} · IST · {days} rolling days · First-party data only</p>
    {since&&start<=since&&<p>Current collection started on {since}. Coverage may be partial.</p>}
    <div className="tiles metricsTiles">{names.map((name,i)=><div key={name}><strong>{totals[i].toLocaleString("en-IN")}</strong>{name}
      {prior&&<p>{totals[i]>prior[i]?"+":""}{totals[i]-prior[i]} vs {prior[i]} previously</p>}</div>)}
      <div><strong>{rate(totals[3],totals[6])}</strong>OTP completions per request</div>
      <div><strong>{rate(totals[4],totals[1])}</strong>Enquiries per visit</div>
    </div>
    <p>{prior?"Compared with the preceding period of equal length.":"No comparable previous period within available history."}</p>
    {!rows.length?<div className="quiet">No consented events recorded in this period. Try a different date range.</div>:<>
      <div className="splitView">
        <section className="surface"><h2>Page views</h2><p>Days with recorded views · IST</p>
          {views.length?<div className="trend">{views.map(([day,n])=><div key={day} tabIndex={0} aria-label={day+", "+n+" views"}>
            <span>{day} · {n}</span><i style={{height:100*n/peak+"%"}}/>
          </div>)}</div>:<p className="quiet">No page views recorded.</p>}
          {!!views.length&&<footer>{views[0][0]}<span>{views.at(-1)?.[0]}</span></footer>}
        </section>
        <section className="surface"><h2>Conversion funnel</h2>
          <Bars values={{Visits:totals[1],"OTP requests":totals[6],"OTP verified":totals[3],Enquiries:totals[4]}}/>
          <p>{totals[1]?(100*totals[4]/totals[1]).toFixed(1)+" enquiries per 100 visits":"Visit ratio unavailable"}. Event totals do not track individual journeys.</p>
        </section>
      </div>
      <div className="breakdowns">{(["source","device","page"] as const).map((key,i)=><section className="surface" key={key}>
        <h2>{["Visit sources","Views by device","Popular pages"][i]}</h2>
        <Bars values={sum(key,key==="source"?"visit":"view")}/>
      </section>)}</div>
    </>}
    <p>Estimated visits count consenting browser tabs once per IST day, not unique people. Rates compare event counts and can include retries or journeys started outside the selected dates.</p>
  </>;
}
