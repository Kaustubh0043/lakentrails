export const dayMs=86400000;
export const metricDay=(now=Date.now())=>new Date(now+19800000).toISOString().slice(0,10);
export const moveDay=(day:string,n:number)=>new Date(Date.parse(day)+n*dayMs).toISOString().slice(0,10);
export function windowFor(days:number,today=metricDay()){
  return {start:moveDay(today,1-days),end:today};
}
export function priorWindow(start:string,end:string,min:string){
  const length=(Date.parse(end)-Date.parse(start))/dayMs+1;
  const prior=moveDay(start,-length);
  return prior<min?null:{start:prior,end:moveDay(start,-1)};
}
export function retentionDays(bundle:object){
  const n="analyticsDays" in bundle?bundle.analyticsDays:undefined;
  return typeof n==="number"&&Number.isInteger(n)&&n>=1&&n<=366?n:0;
}
export function expiry(now:number,days:number){
  return new Date(now+days*dayMs);
}
export function rate(n:number,d:number){return d?(100*n/d).toFixed(1)+"%":"—"}
