export const limits = {
  overnight:"Overnight guests", day:"Day guests", combined:"Combined guests",
  tents:"Tents", rooms:"Rooms", other:"Other units", adults:"Adults per unit", children:"Children per unit",
  group:"Large group threshold", maxGroup:"Largest permitted group",
};
export type Rules = Record<keyof typeof limits,number> & {
  shared:boolean; countChildren:boolean; countInfants:boolean; approveGroups:boolean; allowExclusive:boolean;
  arrival:string; departure:string; dayStart:string; dayEnd:string;
  blocks: { start:string; end:string; units:string[]; blackout:boolean; override:number|null }[];
};
export type Allocation = { reference:string; start:string; end:string; adults:number; children:number; infants:number;
  stay:boolean; units:string[]; exclusive:boolean; approved:boolean };
export const nights=(a:Allocation)=>a.stay? Math.round((Date.parse(a.end)-Date.parse(a.start))/86400000):1;
export function unitCodes(r:Rules){
  return (["tents","rooms","other"] as const).flatMap(type=>Array.from({length:r[type]},(_,i)=>type[0].toUpperCase()+(i+1)));
}
export const heads=(a:Allocation)=>a.adults+a.children+a.infants;
export const counted=(a:Allocation,r:Rules)=>a.adults+(r.countChildren?a.children:0)+(r.countInfants?a.infants:0);
export function occupied(a:Allocation,r:Rules){
  return [a.start+"T"+(a.stay?r.arrival:r.dayStart),a.end+"T"+(a.stay?r.departure:r.dayEnd)];
}
export function conflict(r:Rules,allocations:Allocation[]) {
  const valid=new Set(unitCodes(r));
  const changes:{time:string;delta:number;a:Allocation}[]=[];
  for(const a of allocations){
    if(!a.adults || (a.stay&&(!a.units.length||a.units.some(u=>!valid.has(u)))) ||
      new Set(a.units).size!==a.units.length) return "Assign valid, distinct accommodation units.";
    if(a.stay&&(a.adults>a.units.length*r.adults || a.children+a.infants>a.units.length*r.children))
      return "Unit adult or child limit exceeded.";
    if(heads(a)>r.maxGroup || (heads(a)>=r.group&&r.approveGroups&&!a.approved))return "Large group exceeds the limit or requires owner approval.";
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
    if(day>r.day||night>r.overnight||(r.shared&&day+night>r.combined)||(cap!=null&&day+night>cap))
      return "Guest limit exceeded on "+d+".";
  }
  return "";
}
