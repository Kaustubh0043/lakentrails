import { policies, policyUrl, publicationDates } from "@/lib/legal";
import type { MetadataRoute } from "next";

const SITE_URL = "https://lakentrails.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }> = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/experiences", priority: 0.9, changeFrequency: "monthly" },
    { path: "/packages", priority: 0.9, changeFrequency: "weekly" },
    { path: "/events", priority: 0.9, changeFrequency: "weekly" },
    { path: "/events/christmas-2026", priority: 0.8, changeFrequency: "weekly" },
    { path: "/events/new-year-2027", priority: 0.8, changeFrequency: "weekly" },
    { path: "/gallery", priority: 0.7, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.7, changeFrequency: "monthly" },
    { path: "/book", priority: 0.8, changeFrequency: "weekly" },
  ];

  for (const p of policies) {
    if (publicationDates(p)) pages.push({ path: policyUrl(p.slug), priority: 0.4, changeFrequency: "yearly" });
  }
  return pages.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  }));
}
