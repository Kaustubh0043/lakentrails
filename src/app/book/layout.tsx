import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/pageMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Book Your Stay | Lake N Trails Exotic Glamping",
  description:
    "Check availability and book camping, glamping stays, pool parties or private celebrations at Lake N Trails near Khopoli.",
  path: "/book",
});

export default function BookLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
