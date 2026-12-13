"use client";

import { useState } from "react";
import Image from "next/image";
import { Bike, PawPrint, Sparkles, TreePine } from "lucide-react";

export type NotificationIconKey =
  | "christmas"
  | "new-year"
  | "riders"
  | "pet-celebration";

interface IconAsset {
  webp: string;
  png?: string;
  alt: string;
}

/**
 * Custom notification artwork lives in `public/images/notifications/`.
 * The optimised WebP is requested first; the original PNG is used if the
 * WebP has not been generated yet. A Lucide glyph is the final fallback so
 * the notification centre never renders a broken image.
 */
export const NOTIFICATION_ICON_ASSETS: Record<NotificationIconKey, IconAsset> = {
  christmas: {
    webp: "/images/notifications/christmas.webp",
    png: "/images/notifications/Glowing Ornamented Christmas Tree-1.png",
    alt: "Decorated Christmas tree",
  },
  "new-year": {
    webp: "/images/notifications/new-year.webp",
    png: "/images/notifications/Golden Fireworks and Rockets-2.png",
    alt: "Golden New Year fireworks",
  },
  riders: {
    webp: "/images/notifications/riders.webp",
    png: "/images/notifications/Rugged Orange-Accented Adventure Motorcycle-3.png",
    alt: "Adventure motorcycle",
  },
  "pet-celebration": {
    webp: "/images/notifications/pet-celebration.webp",
    png: "/images/notifications/Party Hat Golden Retriever Puppy-4.png",
    alt: "Golden retriever puppy with a party hat",
  },
};

function FallbackGlyph({ iconKey }: { iconKey: NotificationIconKey }) {
  const className = "h-5 w-5";
  if (iconKey === "christmas") return <TreePine className={className} />;
  if (iconKey === "riders") return <Bike className={className} />;
  if (iconKey === "pet-celebration") return <PawPrint className={className} />;
  return <Sparkles className={className} />;
}

export default function NotificationIcon({
  iconKey,
  className = "",
}: {
  iconKey: NotificationIconKey;
  className?: string;
}) {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const asset = NOTIFICATION_ICON_ASSETS[iconKey];

  if (stage === 2 || (!asset.webp && !asset.png)) {
    return (
      <span className={`flex items-center justify-center text-[#D4AF37] ${className}`}>
        <FallbackGlyph iconKey={iconKey} />
      </span>
    );
  }

  const src = stage === 0 ? asset.webp : (asset.png ?? asset.webp);

  return (
    <Image
      src={src}
      alt={asset.alt}
      width={96}
      height={96}
      unoptimized
      draggable={false}
      onError={() => setStage((current) => (current === 0 ? 1 : 2))}
      className={`h-full w-full object-contain ${className}`}
    />
  );
}
