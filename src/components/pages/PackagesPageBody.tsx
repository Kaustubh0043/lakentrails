"use client";

import Packages from "@/components/sections/Packages";
import PageCta from "@/components/layout/PageCta";
import { useSiteActions } from "@/components/layout/SiteActions";

export default function PackagesPageBody() {
  const { openBooking } = useSiteActions();

  return (
    <>
      <Packages onOpenBooking={openBooking} />
      <PageCta
        experience="stay-package"
        title="Not sure which package fits?"
        description="Share your dates, group size and whether you are travelling with children or pets. We will recommend the right stay and confirm availability."
      />
    </>
  );
}
