import { rates } from "../booking";
import { CELEBRATIONS } from "../celebrations";
export type Offer={id:string; kind:"package"|"event"; title:string; description:string; inclusions:string;
  stay:boolean; weekday:number[]; weekend:number[]; start:string; end:string; pricing:string; available:boolean; version:number};
export const originals:Offer[]=[
  ...(["day-outing","stay-package"] as const).map(id=>({id,kind:"package" as const,title:id==="day-outing"?"Day Outing Package":"Ultimate Stay Package",
    description:"",stay:id==="stay-package",weekday:[...rates[id].weekday],weekend:[...rates[id].weekend],
    inclusions:id==="day-outing"?"Welcome Breakfast\nSumptuous Buffet Lunch\nEvening High Tea with a Lakeside View\nUnlimited Access to Activities & Games":
      "Luxury Glamping Dome or Small Tent Accommodation\nEvening High Tea at Lakeside Sunset\nSpecial Hosted Event (Bonfire, Music, etc.)\nGourmet Dinner & Next-Morning Breakfast",
    start:"",end:"",pricing:"",available:true,version:0})),
  ...CELEBRATIONS.map(e=>({id:e.id,kind:"event" as const,title:e.title,description:e.description,stay:false,weekday:[],weekend:[],
    start:e.countdownTargetIso.slice(0,16),end:e.expiryIso.slice(0,16),inclusions:e.schedule.flatMap(s=>[s.heading,...s.items]).join("\n"),
    pricing:e.pricing?.map(p=>p.label+" · "+p.value).join("\n")??"Contact for Pricing",available:true,version:0})),
];
export type Revision={version:number;action:string;at:string;actor:string;offer:Offer|null};
export type Item={id:string;revision:number;draft?:Offer;live?:Offer|null;history:Revision[]};
export function selectedTariff(o:Offer) {
  return {title:o.title,weekday:o.weekday,weekend:o.weekend,id:o.id,version:o.version};
}
