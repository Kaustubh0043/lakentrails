/**
 * Manually curated Instagram reels.
 *
 * No Instagram API, scraping or automatic synchronisation is used. Fill this
 * list with public reel permalinks and local thumbnails from
 * `public/images/reels/`. The homepage section stays hidden in production
 * until at least one valid reel is enabled.
 */
export interface InstagramReel {
  /** Unique configuration key (used for React keys). */
  id: string;
  /**
   * Self-hosted video under `public/media/reels/`. When present the reel plays
   * natively in the modal — no Instagram embed, no third-party cookies.
   */
  video?: string;
  /** Public permalink, e.g. https://www.instagram.com/reel/ABC123/ */
  permalink: string;
  /** Local thumbnail under /images/reels/ */
  thumbnail: string;
  title: string;
  description: string;
  category?: string;
  displayOrder: number;
  enabled: boolean;
}

export const INSTAGRAM_REELS: readonly InstagramReel[] = [
  // Example (keep disabled until the real file is added):
  // {
  //   id: "lakeside-sunset",
  //   video: "/media/reels/lakeside-sunset.mp4",
  //   thumbnail: "/images/reels/lakeside-sunset.webp",
  //   permalink: "https://www.instagram.com/reel/XXXXXXXXXXX/",
  //   title: "Lakeside sunset",
  //   description: "Golden hour over Adoshi lake.",
  //   category: "Resort",
  //   displayOrder: 1,
  //   enabled: true,
  // },
];

export function getEnabledReels(): InstagramReel[] {
  return [...INSTAGRAM_REELS]
    .filter((reel) => {
      if (!reel.enabled || !reel.thumbnail) return false;

      const hasLocalVideo = Boolean(reel.video);
      const hasInstagramLink =
        /^https:\/\/(www\.)?instagram\.com\/reel\//.test(reel.permalink);

      return hasLocalVideo || hasInstagramLink;
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getReelEmbedUrl(permalink: string): string | null {
  const match = permalink.match(/instagram\.com\/reel\/([^/?#]+)/);
  if (!match) return null;
  return `https://www.instagram.com/reel/${match[1]}/embed/`;
}
