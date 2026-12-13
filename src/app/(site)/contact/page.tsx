import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import Contact from "@/components/sections/Contact";
import PageCta from "@/components/layout/PageCta";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Contact & Directions | Lake N Trails Exotic Glamping",
  description:
    "Contact Lake N Trails Exotic Glamping at Adoshi Dam, Khopoli. Call +91 7058434645, WhatsApp our team or send an enquiry for stays and celebrations.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="We're Here To Help"
        title="Contact &"
        accent="directions"
        description="Adoshi Dam, Mandad Atkargaon, Khopoli 410203 — roughly 1.5 hours from Mumbai and Pune."
      />
      <Contact />
      <PageCta
        title="Ready when you are"
        description="Call, WhatsApp or send an enquiry. Our team will confirm availability and help you choose the right stay."
      />
    </>
  );
}
