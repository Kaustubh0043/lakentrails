"use client";

import About from "@/components/sections/About";
import PremiumAdditions from "@/components/sections/PremiumAdditions";
import PageCta from "@/components/layout/PageCta";

export default function AboutPageBody() {
  return (
    <>
      <About />
      <PremiumAdditions />
      <PageCta
        title="Come see the lake for yourself"
        description="We are on the shoreline of Adoshi Dam near Khopoli — about 1.5 hours from Mumbai and Pune. Ask us for directions, availability or a guided walkthrough."
      />
    </>
  );
}
