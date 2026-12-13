# Instagram reels (self-hosted)

Drop the downloaded reel videos in this folder using lowercase kebab-case names:

```
lakeside-sunset.mp4
campfire-nights.mp4
morning-kayaking.mp4
```

Then add a matching poster frame in `public/images/reels/` with the same name:

```
public/images/reels/lakeside-sunset.webp
```

Finally register each reel in `src/lib/reels.ts`:

```ts
{
  id: "lakeside-sunset",
  video: "/media/reels/lakeside-sunset.mp4",
  thumbnail: "/images/reels/lakeside-sunset.webp",
  permalink: "https://www.instagram.com/reel/XXXX/", // optional
  title: "Lakeside sunset",
  description: "Golden hour over Adoshi lake.",
  category: "Resort",
  displayOrder: 1,
  enabled: true,
}
```

Notes:

- Reels only appear in production when `enabled` is true **and** a `video` file exists.
- Videos are served straight from `public/`, so keep them short (15–30s) and compressed for web (H.264, 720×1280, ≤ 4 MB each is ideal).
- `permalink` is optional and only used for the “Watch on Instagram” link.
