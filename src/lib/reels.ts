export interface InstagramReel {
  id: string;
  title: string;
  category: string;
  description: string;
  video: string;
  thumbnail: string;
  enabled: boolean;
}

function localReel(id: string, title: string, category: string, description: string): InstagramReel {
  return {
    id,
    title,
    category,
    description,
    video: `/media/reels/optimized/${id}.mp4`,
    thumbnail: `/images/reels/${id}.webp`,
    enabled: true,
  };
}

// Display order follows the list. Only local files are used for playback.
export const INSTAGRAM_REELS: readonly InstagramReel[] = [
  localReel("lake-n-trails-exotic-glamping-adoshi-dam", "Adoshi Dam", "Glamping", "A lakeside escape in the hills of Khopoli."),
  localReel("pleasant-morning-at-lake-n-trails-khopol", "A slow morning", "Resort", "A walk through the palms at Lake N Trails."),
  localReel("lake-n-trails-always-something-new-alway", "Open-air cinema", "Activities", "Movie night under the stars."),
  localReel("goodvibes-glamping-camping-viral-lakentr", "After sunset", "Camping", "Lanterns and lights around camp."),
  localReel("christmas-celebration-2026-at-lake-n-tra", "Christmas 2026", "Christmas", "Celebrate Christmas by the lake."),
  localReel("lake-n-trails-presents-welcome-2027-cele", "Welcome 2027", "New Year", "Count down to midnight at Lake N Trails."),
  localReel("happy-diwali-from-lake-n-trails-exotic-g", "Diwali by the lake", "Diwali", "Festival lights at Lake N Trails."),
];

export function getEnabledReels() {
  return INSTAGRAM_REELS.filter((reel) => reel.enabled && reel.video && reel.thumbnail);
}
