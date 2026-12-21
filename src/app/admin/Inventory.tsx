import { useState } from "react";
import { limits,manualRules,type Rules } from "@/lib/management/inventory";
import { originals,selectedTariff,type Offer } from "@/lib/management/offers";

export type Run=(action:string,data:Record<string,unknown>)=>Promise<void>;
export const formValues=(form:HTMLFormElement)=>Object.fromEntries(new FormData(form)) as Record<string,string>;
export const splitUnits=(s:string)=>s.split(",").map(v=>v.trim().toUpperCase()).filter(Boolean);
export function Inventory({inventory,run}:{inventory?:{rules:Rules;revision:number};run:Run}){
  const r=inventory?.rules;
  const [blocks,setBlocks]=useState(r?.blocks??[]);
  const switches={shared:"Share day and overnight capacity",countChildren:"Count children toward guest limit",countInfants:"Count infants toward guest limit",approveGroups:"Require owner approval for large bookings",allowExclusive:"Allow exclusive use"};
  const times={arrival:"Check-in",departure:"Check-out",dayStart:"Day opening",dayEnd:"Day closing"};
  return <form className="box" onSubmit={e=>{
    e.preventDefault();const fields=formValues(e.currentTarget);
    const values:Record<string,unknown>={...fields,revision:inventory?.revision??0,approved:fields.approved==="on",save:true};
    for(const key of Object.keys(limits))values[key]=fields[key]===""?null:Number(fields[key]);
    for(const key of Object.keys(switches))values[key]=fields[key]==="yes";
    values.blocks=blocks.map((_,i)=>({start:fields["start"+i],end:fields["end"+i],units:splitUnits(fields["units"+i]),
      blackout:!!fields["blackout"+i],override:fields["override"+i]?Number(fields["override"+i]):null}));
    void run("inventory",values);
  }}>
    <h2>Guest and unit limits</h2>
    <p>Only enter verified limits. Blank means unknown. Zero means unavailable. Unit codes start at T1, R1 and O1. Child limits include infants.</p>
    <div className="fields">
      {(Object.keys(limits) as (keyof typeof limits)[]).map(k=><label key={k}>{limits[k]}<input type="number" min={k==="group"?1:0} name={k} placeholder="Unknown" defaultValue={r?.[k]??""}/></label>)}
    </div>
    <details><summary>Counting rules, approvals and hours</summary>
      <div className="fields">
        {(Object.keys(switches) as (keyof typeof switches)[]).map(k=><label key={k}>{switches[k]}<select name={k} defaultValue={(r??manualRules)[k]?"yes":"no"}><option value="yes">Yes</option><option value="no">No</option></select></label>)}
        {(Object.keys(times) as (keyof typeof times)[]).map(k=><label key={k}>{times[k]} · IST<input type="time" name={k} defaultValue={(r??manualRules)[k]}/></label>)}
      </div>
      <p>Leave day hours blank to check the full date for conflicts.</p>
    </details>
    <h2>Maintenance, closures and event limits</h2>
    {blocks.map((b,i)=><fieldset key={i+"-"+b.start+"-"+b.end} className="fields">
      <label>First day<input type="date" required name={"start"+i} defaultValue={b.start}/></label>
      <label>Last day<input type="date" required name={"end"+i} defaultValue={b.end}/></label>
      <label>Unavailable units<input name={"units"+i} defaultValue={b.units.join(", ")}/></label>
      <label>Event guest cap<input type="number" min={0} name={"override"+i} defaultValue={b.override??""}/></label>
      <label>Full blackout<input type="checkbox" name={"blackout"+i} defaultChecked={b.blackout}/></label>
      <button type="button" onClick={()=>setBlocks(blocks.filter(x=>x!==b))}>Remove</button>
    </fieldset>)}
    <button type="button" onClick={()=>setBlocks([...blocks,{start:"",end:"",units:[],blackout:false,override:null}])}>Add period</button>
    <label className="check"><input type="checkbox" required name="approved"/>I have verified these rules and approve their use for confirmations.</label>
    <button className="gold">Save verified rules</button>
  </form>;
}
export function Manual({run,offers}:{run:Run;offers:Offer[]}){
  const packages=[...offers,...originals.filter(o=>o.kind==="package"&&!offers.some(p=>p.id===o.id))].filter(o=>o.available);
  const [key]=useState(()=>crypto.randomUUID());
  return <form className="box" onSubmit={e=>{
    e.preventDefault();const f=formValues(e.currentTarget);
    const guests=Object.fromEntries(["adults","childrenAbove5","childrenBelow5","infants","pets"].map(k=>[k,Number(f[k])]));
    const selected=packages.find(o=>o.id===f.experience);
    if(!selected)return;
    void run("manual",{key,adult:!!f.adult,channel:f.channel,booking:{name:f.name,phone:f.phone,email:f.email,notes:f.notes,offer:selectedTariff(selected),
      checkIn:f.checkIn,checkOut:selected.stay?f.checkOut:f.checkIn,experience:selected.stay?"stay-package":"day-outing",guests:{...guests,isLargeEvent:!!f.large}}});
  }}>
    <h2>Record an enquiry</h2><p>Saving creates a New enquiry. Confirm separately after verifying availability.</p>
    <div className="fields">
      <label>Source<select name="channel"><option value="phone">Telephone</option><option value="whatsapp">WhatsApp</option></select></label>
      <label>Package<select name="experience" required>{packages.map(o=><option key={o.id} value={o.id}>{o.title}</option>)}</select></label>
      <label>Guest name<input required name="name" maxLength={100}/></label><label>Phone<input required name="phone" type="tel"/></label>
      <label>Email (optional)<input type="email" name="email"/></label>
      <label>Arrival<input required type="date" name="checkIn"/></label><label>Checkout for stays<input type="date" name="checkOut"/></label>
      {Object.entries({adults:"Adults",childrenAbove5:"Children 5–12",childrenBelow5:"Under 5 excluding infants",infants:"Infants",pets:"Pets"}).map(([k,label])=><label key={k}>{label}<input required type="number" min={k==="adults"?1:0} name={k} defaultValue={k==="adults"?1:0}/></label>)}
    </div>
    <label className="check"><input type="checkbox" name="large"/>Large event · enter verified counts at confirmation</label>
    <label>Guest requests<textarea name="notes" maxLength={1500}/></label>
    <label className="check"><input type="checkbox" name="adult" required/>The guest is an adult and authorized this enquiry.</label>
    <button className="gold">Save enquiry</button>
  </form>
}
