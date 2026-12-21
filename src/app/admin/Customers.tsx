import { formValues, type Run } from "./Inventory";
type Profile={_id:string;name:string;email:string;phone:string;visits:{reference:string;arrival:string;package:string;status:string;marketing:boolean;reviewAt:string;protected:boolean;legalHold:boolean}[]};
export default function Customers({rows,count,page,owner,run,search,due,filter}:{rows:Profile[];count:number;page:number;owner:boolean;run:Run;search:string;due:boolean;filter:(page:number,s:string,due:boolean)=>void}){
  return <>
    <form className="tools" onSubmit={e=>{e.preventDefault();const f=formValues(e.currentTarget);filter(1,f.search,!!f.due)}}>
      <input aria-label="Customer search" placeholder="Search customers" type="search" name="search" defaultValue={search} maxLength={80}/>
      <label className="check"><input type="checkbox" name="due" defaultChecked={due}/>Retention review due</label>
      <button>Filter</button>
    </form>
    <p>{count} profiles · Grouped by email or, when absent, phone. Verify identity before disclosing records.</p>
    {rows.map(c=><details className="box" key={c._id}><summary>{c.name} · {c.visits.length} enquiries</summary>
      <div className="contact"><a href={"tel:"+c.phone}>{c.phone}</a><a href={"https://wa.me/"+c.phone.replace(/\D/g,"")} target="_blank" rel="noreferrer">WhatsApp</a>
        {c.email&&<a href={"mailto:"+c.email}>{c.email}</a>}</div>
      {c.visits.map(v=><section key={v.reference}><h3>{v.arrival} · {v.package} · {v.status}</h3><p>{v.reference}</p>
        <p>{v.legalHold?"On legal hold":v.protected?"Protected booking":"Retention review "+new Date(v.reviewAt).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})} · Marketing {v.marketing?"yes":"no"}</p>
        {owner&&<details><summary>Privacy actions</summary><form onSubmit={e=>{e.preventDefault();void run("privacy",{...formValues(e.currentTarget),target:v.reference,reviewed:true})}}>
          <label>Action<select name="operation">
            <option value="withdraw">Withdraw marketing</option>
            <option value={v.legalHold?"release":"hold"}>{v.legalHold?"Release":"Place"} legal hold</option>
            {!v.protected&&!v.legalHold&&<option value="delete">Permanently delete this enquiry</option>}
          </select></label>
          <label>For deletion, type the reference<input name="confirm"/></label>
          <label className="check"><input type="checkbox" required/>Identity, legal retention and deletion authority verified</label>
          <button>Apply action</button></form></details>}
      </section>)}
    </details>)}
    <div className="pager"><button disabled={page===1} onClick={()=>filter(page-1,search,due)}>Previous</button>{page}<button disabled={20*page>=count} onClick={()=>filter(page+1,search,due)}>Next</button></div>
  </>;
}
