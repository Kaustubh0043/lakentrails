import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import EventsPageBody from "@/components/pages/EventsPageBody";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Upcoming Events & Celebrations | Lake N Trails",
  description:
    "Christmas 2026 and Welcome 2027 celebrations at Lake N Trails Exotic Glamping, plus year-round Rider's Special pitstops and pet birthday experiences.",
  path: "/events",
});

export default function EventsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Dynamic Gatherings"
        title="Upcoming events &"
        accent="celebrations"
        description="Seasonal festivities and recurring lakeside gatherings. Every event booking is handled directly by our team."
      />
      <EventsPageBody />
    </>
  );
}
