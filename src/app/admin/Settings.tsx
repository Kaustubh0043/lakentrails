import { roles,type Role } from "@/lib/management/permissions";
import {formValues,type Run} from "./Inventory";
type Props={
  business:{name:string;email:string;address:string;phone:string;muted:string[]}; recipients:string[];
  members:{email:string;role:Role;disabled:boolean;self:boolean;fixed:boolean}[];
  events:{actor:string;action:string;at:string;target:string}[];
  metricsRevision:number;proposedDays:number;days:number;active:boolean;approved:boolean;run:Run;
};
export default function Settings({business,recipients,members,events,metricsRevision,proposedDays,days,active,approved,run}:Props){
  return <>
    <form className="box" onSubmit={e=>{
      e.preventDefault();const fields=formValues(e.currentTarget);
      void run("preferences",{...fields,metricsRevision,active:!!fields.active,muted:recipients.filter((_,i)=>!fields["recipient"+i])});
    }}>
      <h2>Internal business directory</h2><p>For the management team. Public contact details and approved policies are maintained separately.</p>
      <div className="fields">{(["name","address","email","phone"] as const).map(k=>
        <label key={k}>{k}<input required defaultValue={business[k]} name={k}/></label>)}</div>
      <h3>Owner notification recipients</h3>
      {recipients.map((r,i)=><label className="check" key={r}><input type="checkbox" defaultChecked={!business.muted.includes(r)} name={"recipient"+i}/>{r}</label>)}
      {!recipients.length&&<p>No recipients authorized on this server.</p>}
      <h3>First-party web analytics</h3>
      <p>Retention schedule · {days} days for events and totals. Any change requires revised disclosures and approval of the new policy version.</p>
      <label>Proposed retention in days · turn collection off to propose a change<input type="number" name="days" min="1" max="366" defaultValue={proposedDays} required/></label>
      {!approved&&<p className="notice">Locked pending authorization and updated privacy and cookie policies.</p>}
      <label className="check"><input type="checkbox" name="active" defaultChecked={active} disabled={!approved}/>Enable collection</label>
      <button>Save preferences</button>
    </form>
    <section className="box"><h2>Team access</h2>
      <p>Changes revoke active sessions. Credentials and initial owners are managed on the server.</p>
      {members.map(m=><form key={m.email} className="tools" onSubmit={e=>{
        e.preventDefault();const fields=formValues(e.currentTarget);
        if(confirm("Update access and revoke existing sessions?"))void run("account",{email:m.email,role:fields.role??m.role,disabled:!!fields.disabled});
      }}>
        <label>{m.email}<select disabled={m.fixed||m.self} defaultValue={m.role} name="role">{roles.map(r=><option key={r}>{r}</option>)}</select></label>
        {!m.fixed&&!m.self&&<label className="check"><input type="checkbox" name="disabled" defaultChecked={m.disabled}/>Disable</label>}
        {!m.self&&<button>{m.fixed?"Revoke sessions":"Update access"}</button>}
      </form>)}
    </section>
    <section className="box"><h2>Recent audit activity</h2>
      {events.map((e,i)=><div className="change" key={i}><strong>{e.action}</strong><p>{e.actor} · {new Date(e.at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST · {e.target}</p></div>)}
    </section>
  </>;
}
