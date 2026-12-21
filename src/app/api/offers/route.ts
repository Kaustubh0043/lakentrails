import { bookingDatabase } from "@/lib/bookingStore";
import { publicOffers } from "@/lib/management/catalog";
export const dynamic="force-dynamic";
export async function GET(){
  try {
    return Response.json(await publicOffers((await bookingDatabase()).db),{headers:{"Cache-Control":"no-store"}});
  } catch { return Response.json([],{status:503}); }
}
