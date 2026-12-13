import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import ExperiencesPageBody from "@/components/pages/ExperiencesPageBody";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Resort Experiences | Lake N Trails Exotic Glamping",
  description:
    "Explore lakeside camping, infinity pool afternoons, sunset dining, kayaking, bonfires and the complimentary Rider's Special breakfast ride at Lake N Trails.",
  path: "/experiences",
});

export default function ExperiencesPage() {
  return (
    <>
      <PageHeader title="Resort experiences" />
      <ExperiencesPageBody />
    </>
  );
}
