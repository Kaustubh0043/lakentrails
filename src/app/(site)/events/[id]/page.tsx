import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventDetailPageBody from "@/components/pages/EventDetailPageBody";
import {
  CELEBRATIONS,
  getCelebrationById,
  type CelebrationId,
} from "@/lib/celebrations";
import { createPageMetadata } from "@/lib/pageMetadata";

interface EventRouteProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return CELEBRATIONS.map((event) => ({ id: event.id }));
}

export async function generateMetadata({
  params,
}: EventRouteProps): Promise<Metadata> {
  const { id } = await params;
  const event = getCelebrationById(id as CelebrationId);

  if (!event) {
    return {
      title: "Event not found | Lake N Trails",
    };
  }

  return createPageMetadata({
    title: `${event.title} | Lake N Trails Exotic Glamping`,
    description: event.description,
    path: `/events/${event.id}`,
    image: event.poster.src,
  });
}

export default async function EventPage({ params }: EventRouteProps) {
  const { id } = await params;
  const event = getCelebrationById(id as CelebrationId);

  if (!event) notFound();

  return <EventDetailPageBody eventId={event.id} />;
}
