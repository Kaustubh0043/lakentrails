import type { Metadata } from "next";

const SITE_URL = "https://lakentrails.in";
const DEFAULT_IMAGE = "/images/og-image.jpg";

export function createPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  const url = `${SITE_URL}${path}`;
  const imageUrl = image.startsWith("http") ? image : `${SITE_URL}${image}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Lake N Trails Exotic Glamping",
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: imageUrl,
          ...(image === DEFAULT_IMAGE ? { width: 1200, height: 630 } : {}),
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}
