import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import AboutPageBody from "@/components/pages/AboutPageBody";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "About Lake N Trails | Lakeside Glamping near Khopoli",
  description:
    "Discover Lake N Trails Exotic Glamping — a Bali-inspired lakeside resort near Adoshi Dam, Khopoli with camping, pool, bonfires, kayaking and pet-friendly stays.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="The Sanctuary"
        title="Where lush tropics meet"
        accent="serene waters"
        description="A futuristic lakeside tropical resort designed for seekers of luxury, nature and electric vibes — tucked beside Adoshi Dam in Khopoli."
      />
      <AboutPageBody />
    </>
  );
}
