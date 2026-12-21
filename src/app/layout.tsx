import type { Metadata } from "next";
import {
  Playfair_Display,
  Manrope,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import CelebrationOverlay from "@/components/celebrations/CelebrationOverlay";
import CookieSettings from "@/components/layout/CookieSettings";
import Footer from "@/components/sections/Footer";
import SiteShell from "./SiteShell";
import { OffersProvider } from "@/components/layout/Offers";
import { approved } from "@/lib/management/analytics";

const luxurySerif = Playfair_Display({
  variable: "--font-luxury-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const festiveDisplay = Plus_Jakarta_Sans({
  variable: "--font-festive-display",
  subsets: ["latin"],
  style: ["normal"],
  display: "swap",
});

const festiveSans = Manrope({
  variable: "--font-festive-sans",
  subsets: ["latin"],
  display: "swap",
});

const festiveCountdown = Space_Grotesk({
  variable: "--font-festive-countdown",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lakentrails.in"),
  title: "Lake N Trails Exotic Glamping | Luxury Lakeside Tropical Escape Khopoli",
  description:
    "Explore lakeside glamping, day outings, kayaking and celebrations at Adoshi Dam in Khopoli. Compare packages and send a booking enquiry.",
  keywords: [
    "Lake N Trails",
    "Lake N Trails Exotic Glamping",
    "Khopoli resort",
    "lakeside resort",
    "tropical resort Maharashtra",
    "luxury lakeside camping",
    "group events Khopoli",
    "pool party resort",
    "pet-friendly resort Khopoli",
    "kayaking boating Khopoli",
    "Adoshi Dam resort",
  ],
  authors: [{ name: "Lake N Trails Exotic Glamping" }],
  alternates: {
    canonical: "https://lakentrails.in",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Lake N Trails Exotic Glamping | Luxury Lakeside Tropical Escape",
    description:
      "Escape Ordinary, Experience Exotic. Immerse yourself in a luxurious tropical Bali vibe with dynamic nightlife, kayaking, pool parties, and stargazing.",
    url: "https://lakentrails.in",
    siteName: "Lake N Trails Exotic Glamping",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://lakentrails.in/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Lake N Trails Exotic Glamping",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lake N Trails Exotic Glamping | Luxury Lakeside Tropical Escape",
    description:
      "Escape Ordinary, Experience Exotic. Immerse yourself in a luxurious tropical Bali vibe with dynamic nightlife, kayaking, pool parties, and stargazing.",
    images: ["https://lakentrails.in/images/og-image.jpg"],
  },
  verification: {
    google: "Jm4LCwh6HmhUZP4TU4nz61oxx5Vx5uFqbKizgFmat1o",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${luxurySerif.variable} ${festiveDisplay.variable} ${festiveSans.variable} ${festiveCountdown.variable} scroll-smooth`}
      style={{ backgroundColor: "#030a16", colorScheme: "dark" }}
    >
      <head>
        <meta name="color-scheme" content="dark" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Resort",
              name: "Lake N Trails Exotic Glamping",
              url: "https://lakentrails.in",
              image: "https://lakentrails.in/images/og-image.jpg",
              logo: "https://lakentrails.in/images/resort-mark.png",
              telephone: "+91-7058434645",
              email: "lakentrailsglamping@gmail.com",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Adoshi Dam, Mandad Atkargaon",
                addressLocality: "Khopoli",
                addressRegion: "Maharashtra",
                postalCode: "410203",
                addressCountry: "IN",
              },
              sameAs: ["https://www.instagram.com/lakentrails/"],
            }),
          }}
        />
      </head>
      <body className="font-sans antialiased bg-[#030a16] text-[#fcfbf7] selection:bg-sunset selection:text-white">
        <SiteShell admin={children}>
          <CookieSettings metrics={approved()}>
            <OffersProvider>{children}</OffersProvider>
            <Footer />
            <CelebrationOverlay />
          </CookieSettings>
        </SiteShell>
      </body>
    </html>
  );
}
