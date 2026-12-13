import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import Gallery from "@/components/sections/Gallery";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Photo & Video Gallery | Lake N Trails Exotic Glamping",
  description:
    "Real photos and videos from Lake N Trails — lakeside tents, pool evenings, sunsets, Rider's Special pitstops and pet birthday celebrations.",
  path: "/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Real Moments"
        title="Photo & video"
        accent="gallery"
        description="A look at the shoreline, the stays and the celebrations — filmed and photographed at Lake N Trails."
      />
      <Gallery />
    </>
  );
}
