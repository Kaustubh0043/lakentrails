import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import PackagesPageBody from "@/components/pages/PackagesPageBody";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Stay Packages & Pricing | Lake N Trails Exotic Glamping",
  description:
    "Compare the Day Outing and Ultimate Stay packages at Lake N Trails — verified weekday and weekend pricing, inclusions and booking options.",
  path: "/packages",
});

export default function PackagesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Stays & Day Visits"
        title="Accommodation"
        accent="packages"
        description="Clear, verified pricing for day outings and luxury glamping stays. Rates differ on long weekends and holidays."
      />
      <PackagesPageBody />
    </>
  );
}
