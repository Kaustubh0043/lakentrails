import type { Metadata } from "next";
import { createHash } from "node:crypto";
import bundle from "@/lib/bookingPolicies.json";
import { getPolicy, publicationDates } from "@/lib/legal";
import { PolicyNotice } from "./PolicyNotice";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Book Your Stay | Lake N Trails Exotic Glamping",
  description:
    "Estimate prices and enquire about availability for day trips and overnight stays at Lake N Trails in Khopoli. Reservations require confirmation by the team.",
  path: "/book",
});

export default function BookLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cancellation = getPolicy("cancellation")!;
  const notice = {
    digest: createHash("sha256").update(JSON.stringify(bundle)).digest("hex"),
    email: bundle.email, phone: bundle.phone, marketing: bundle.marketing,
    designation: publicationDates(cancellation) ? "" : " · Draft",
    cancellation: cancellation.sections[0].items,
    links: ["cancellation", "booking", "safety", "pets"].map(slug => ({ slug, title: getPolicy(slug)!.title })),
  };
  return <PolicyNotice value={notice}>{children}</PolicyNotice>;
}
