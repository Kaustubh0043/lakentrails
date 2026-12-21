import { audit,ensure,field,range,type Context } from "./base";
import { records } from "./records";
import { csv,xlsx,type Sheet } from "./spreadsheet";
import { statuses } from "../adminTypes";

export async function reports(ctx:Context){
  const {start,end}=range(ctx.data);
  const kind=field(ctx.data.report??"Enquiries");
  const status=field(ctx.data.filter??"All");
  ensure(["Enquiries","Bookings","Payments","Customers","Revenue"].includes(kind)&&
    (status==="All"||statuses.some(s=>s===status)),"Invalid report.");
  const mode=["Payments","Revenue"].includes(kind)?"payments":kind==="Bookings"?"bookings":"customers";
  const rows=(await records(ctx,mode)).filter(r=>(status==="All"||r.status===status)&&(kind!=="Bookings"||r.everConfirmed||r.status==="Confirmed"));
  const sheet:Sheet=[];
  if(kind==="Payments"||kind==="Revenue"){
    const months=new Map<string,{gross:number;refund:number}>();
    if(kind==="Payments")sheet.push(["Date","Booking","Receipt","Method","Net INR","Status"]);
    for(const r of rows) for(const p of r.payments){
      if(p.date<start||p.date>end)continue;
      if(kind==="Payments")sheet.push([p.date,r.reference,p.reference,p.method,p.amount,r.status]);
      const key=p.date.slice(0,7),m=months.get(key)??{gross:0,refund:0};
      if(p.amount>0)m.gross+=Math.round(p.amount*100);else m.refund-=Math.round(p.amount*100);
      months.set(key,m);
    }
    if(kind==="Revenue"){
      sheet.push(["Month","Receipts INR","Refunds INR","Net receipts INR"]);
      for(const [month,m] of [...months].sort())sheet.push([month,m.gross/100,m.refund/100,(m.gross-m.refund)/100]);
    }
  }else if(kind==="Customers"){
    sheet.push(["Name","Email","Phone","Enquiries"]);
    const groups=new Map<string,number>();
    for(const {booking:b} of rows){
      const id=b.email||b.phone,prior=groups.get(id);
      if(prior)sheet[prior][3]=Number(sheet[prior][3])+1;
      else {groups.set(id,sheet.length);sheet.push([b.name,b.email,b.phone,1])}
    }
  }else{
    sheet.push(["Reference","Guest","Package","Arrival","Departure","Status","Estimated INR","Confirmed INR","Received INR","Outstanding INR"]);
    for(const r of rows)sheet.push([r.reference,r.booking.name,r.pricing.packageName,r.booking.checkIn,r.booking.checkOut,r.status,r.pricing.total??"",r.value??"",r.received??0,
      r.status==="Confirmed"?Math.round(((r.value??0)-r.received)*100)/100:0]);
  }
  if(ctx.data.action!=="export")return {sheet};
  const excel=ctx.data.format==="xlsx";
  await audit(ctx.db,ctx.user,"export "+kind,[start,end,status,excel?"xlsx":"csv",sheet.length-1].join(" "));
  return new Response(excel?xlsx(sheet):csv(sheet),{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
    "Content-Type":excel?"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"text/csv;charset=utf-8",
    "Content-Disposition":'attachment; filename="'+kind+"-"+start+(excel?".xlsx":".csv")+'"'}});
}
