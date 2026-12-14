"use client";

import { useRef } from "react";
import { useInView } from "framer-motion";
import widths from "./cardWidths.json";

const variants: Record<string, number[]> = widths;

// The parent reserves the card size. Limit native lazy loading's lookahead
// so it doesn't fetch entire horizontal tracks or several rows of posters.
export default function CardImage({ src, alt, className, loading, margin = "200px 0px" }: {
  src: string;
  alt: string;
  className: string;
  loading: "lazy";
  margin?: "0px" | "200px 0px";
}) {
  const ref = useRef<HTMLImageElement>(null);
  const near = useInView(ref, { once: true, margin });
  const variant = variants[src];
  const thumbnail = "/media/cards/" + src.split("/").pop();

  return (
    // eslint-disable-next-line @next/next/no-img-element -- local variants with explicit width descriptors
    <img
      ref={ref}
      className={className}
      alt={near ? alt : ""}
      loading={loading}
      decoding="async"
      sizes="(min-width: 1440px) 440px, (min-width: 768px) 32vw, 94vw"
      srcSet={near && variant ? `${thumbnail} ${variant[0]}w, ${src} ${variant[1]}w` : undefined}
      src={near ? src : undefined}
    />
  );
}
