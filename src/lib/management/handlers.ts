import { calendar, records } from "./records";
import { customers,privacy } from "./customers";
import { recordPayment } from "./finance";
import { reviews } from "./reviews";
import { reports } from "./reports";
import { catalog, publicOffers } from "./catalog";
import { settings } from "./settings";
import { inbox } from "./inbox";
import { after } from "next/server";
import { notifyOwners } from "../notifyOwners";
import { Invalid, type Context } from "./base";
import { inventory, manual, update } from "./reservations";

export async function handle(ctx: Context):Promise<object> {
  switch(ctx.data.action){
    case "settings":case "preferences":case "account":return settings(ctx);
    case "inbox":case "read":case "retry":case "delivery":return inbox(ctx);
    case "payments":return {rows:await records(ctx,"payments")};
    case "payment":return recordPayment(ctx);
    case "customers":return customers(ctx);
    case "privacy":return privacy(ctx);
    case "catalog":case "draft":case "publish":case "archive":case "rollback":return catalog(ctx);
    case "reviews":case "moderate":return reviews(ctx);
    case "reports":case "export":return reports(ctx);
    case "manual": {
      if(ctx.data.options===true)return {offers:(await publicOffers(ctx.db)).filter(o=>o.kind==="package")};
      const result=await manual(ctx);
      if(result.fresh)after(()=>notifyOwners(result.enquiry));
      return {ok:true};
    }
    case "calendar":return calendar(ctx);
    case "inventory":return inventory(ctx);
    case "update":return update(ctx);
    default:throw new Invalid("Invalid action.");
  }
}
