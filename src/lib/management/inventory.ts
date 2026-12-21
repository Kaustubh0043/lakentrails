export const limits = {
  overnight:"Overnight guests", day:"Day guests", combined:"Combined guests",
  tents:"Tents", rooms:"Rooms", other:"Other units", adults:"Adults per unit", children:"Children per unit",
  group:"Large group threshold", maxGroup:"Largest permitted group",
};
export type Rules = Partial<Record<keyof typeof limits,number|null>> & {
  shared:boolean; countChildren:boolean; countInfants:boolean; approveGroups:boolean; allowExclusive:boolean;
  arrival:string; departure:string; dayStart:string; dayEnd:string;
  blocks: { start:string; end:string; units:string[]; blackout:boolean; override:number|null }[];
};
// Standard stay times from the approved resort rules. Empty day times mean
// the full date is considered for conflict checks, not published opening hours.
export const manualRules: Rules = {
  arrival:"15:00", departure:"11:00", dayStart:"", dayEnd:"",
  shared:true, countChildren:true, countInfants:true, approveGroups:false,
  allowExclusive:false, blocks:[],
};
const types=["tents","rooms","other"] as const;
export type Allocation = { reference:string; start:string; end:string; adults:number; children:number; infants:number;
  stay:boolean; units:string[]; exclusive:boolean; approved:boolean };
export const nights=(a:Allocation)=>a.stay? Math.round((Date.parse(a.end)-Date.parse(a.start))/86400000):1;
export function validUnit(r:Rules,code:string){
  if(!/^[TRO][1-9]\d{0,3}$/.test(code))return false;
  const count=r[code[0]==="T"?"tents":code[0]==="R"?"rooms":"other"];
  return count==null||Number(code.slice(1))<=count;
}
export const heads=(a:Allocation)=>a.adults+a.children+a.infants;
export const counted=(a:Allocation,r:Rules)=>a.adults+(r.countChildren?a.children:0)+(r.countInfants?a.infants:0);
export function occupied(a:Allocation,r:Rules){
  return [a.start+"T"+(a.stay?r.arrival:r.dayStart||"00:00"),a.end+"T"+(a.stay?r.departure:r.dayEnd||"24:00")];
}
export function warnings(r:Rules,a:Allocation,others:Allocation[]) {
  const messages:string[]=[];
  if ((a.stay?r.overnight:r.day)==null || (r.shared&&r.combined==null))
    messages.push("Guest capacity is not fully configured.");
  if(a.stay && (!a.units.length || types.some(k=>r[k]==null) || r.adults==null || r.children==null))
    messages.push("Verify accommodation and sleeping arrangements manually.");
  if(!a.stay&&!r.dayStart) messages.push("Confirm day visit hours with the resort.");
  if(r.group!=null&&heads(a)>=r.group&&!r.approveGroups)
    messages.push("Large group. Verify arrangements for the full party.");
  const [start,end]=occupied(a,r);
  const overlaps=others.filter(o=>{
    const [s,e]=occupied(o,r);
    return s<end&&start<e;
  });
  if(overlaps.length) messages.push(`${overlaps.length} other reservation(s) overlap. Check availability with the team.`);
  return messages;
}
export function conflict(r:Rules,allocations:Allocation[]) {
  const changes:{time:string;delta:number;a:Allocation}[]=[];
  for(const a of allocations){
    const assign=types.some(k=>r[k]!=null)||r.adults!=null||r.children!=null||
      r.blocks.some(b=>b.units.length&&b.start<=a.end&&b.end>=a.start);
    if(!a.adults || (a.stay&&((assign&&!a.units.length)||a.units.some(u=>!validUnit(r,u)))) ||
      new Set(a.units).size!==a.units.length) return "Assign valid, distinct accommodation units.";
    if(a.stay&&((r.adults!=null&&a.adults>a.units.length*r.adults) || (r.children!=null&&a.children+a.infants>a.units.length*r.children)))
      return "Unit adult or child limit exceeded.";
    if((r.maxGroup!=null&&heads(a)>r.maxGroup) || (r.group!=null&&heads(a)>=r.group&&r.approveGroups&&!a.approved))return "Large group exceeds the limit or requires owner approval.";
    if(a.exclusive&&!r.allowExclusive)return "Exclusive bookings are disabled.";
    const [start,end]=occupied(a,r);
    if(start>=end)return "Invalid occupancy interval.";
    changes.push({time:start,delta:1,a},{time:end,delta:-1,a});
    for(const b of r.blocks) {
      if(b.end<a.start||b.start+"T00:00">=end)continue;
      if(b.blackout||b.units.some(u=>a.units.includes(u)))return "Blackout or maintenance conflict.";
      if(b.override!==null&&b.start>a.start)changes.push({time:b.start+"T00:00",delta:0,a});
    }
  }
  let day=0,night=0,exclusive=0,active=0;
  const used=new Set<string>();
  for(const {time,delta,a} of changes.sort((a,b)=>a.time.localeCompare(b.time)||a.delta-b.delta)){
    if(delta!==0) {
      for(const u of a.units){
        if(delta>0&&used.has(u))return "Unit already occupied: "+u;
        if(delta>0)used.add(u);else used.delete(u);
      }
      active+=delta;
      if(a.exclusive)exclusive+=delta;
      if(a.stay)night+=delta*counted(a,r);else day+=delta*counted(a,r);
    }
    if(delta<0)continue;
    if(exclusive&&active>1)return "An exclusive booking overlaps this stay.";
    const d=time.slice(0,10);
    const cap=r.blocks.find(b=>b.override!==null&&b.start<=d&&b.end>=d)?.override;
    if((r.day!=null&&day>r.day)||(r.overnight!=null&&night>r.overnight)||(r.shared&&r.combined!=null&&day+night>r.combined)||(cap!=null&&day+night>cap))
      return "Guest limit exceeded on "+d+".";
  }
  return "";
}
