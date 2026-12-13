"use client";

import Experiences from "@/components/sections/Experiences";
import PageCta from "@/components/layout/PageCta";
import { useSiteActions } from "@/components/layout/SiteActions";

export default function ExperiencesPageBody() {
  const { openBooking } = useSiteActions();

  return (
    <>
      <Experiences onOpenBooking={openBooking} />
      <PageCta
        experience="camping"
        title="Build your own lakeside day"
        description="Camping, pool time, sunset dining, kayaking or a rider pitstop — tell us what you have in mind and we will shape the experience around your group."
      />
    </>
  );
}
