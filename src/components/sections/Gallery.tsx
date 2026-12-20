"use client";

import CardImage from "./CardImage";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { acquireOverlay } from "@/lib/overlay";
import { optimizedImage, optimizedVideo } from "@/lib/mediaAssets";
import { X, Maximize2, ChevronLeft, ChevronRight, Play } from "lucide-react";

interface GalleryItem {
  src: string;
  title: string;
  category: string;
  type: "image" | "video";
  poster?: string;
  colSpan?: string;
  rowSpan?: string;
}

const RIDER_SPECIAL_FILES: ReadonlyArray<{
  file: string;
  type: "image" | "video";
}> = [
  { file: "20260719_085827.jpg.jpeg", type: "image" },
  { file: "20260719_085841.jpg.jpeg", type: "image" },
  { file: "20260719_085847.jpg.jpeg", type: "image" },
  { file: "20260719_085850.jpg.jpeg", type: "image" },
  { file: "20260719_110050.jpg.jpeg", type: "image" },
  { file: "20260719_122956.jpg", type: "image" },
  { file: "20260719_123000.jpg.jpeg", type: "image" },
  { file: "DVP_9279.JPG", type: "image" },
  { file: "DVP_9280.JPG", type: "image" },
  { file: "IMG_6641.MOV", type: "video" },
  { file: "VID-20260719-WA0105.mp4", type: "video" },
  { file: "VID-20260719-WA0106.mp4", type: "video" },
  { file: "VID-20260719-WA0108.mp4", type: "video" },
  { file: "VID-20260719-WA0192.mp4", type: "video" },
];

const riderSpecialItems: GalleryItem[] = RIDER_SPECIAL_FILES.map(
  ({ file, type }) => ({
    src: `/images/Rider's Special/${file}`,
    title: "Rider's Special Pitstop",
    category: "Riders Special",
    type,
    colSpan: "md:col-span-1",
    rowSpan: "h-[300px] md:h-[350px]",
  })
);

export default function Gallery() {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const viewer = useRef<HTMLDialogElement>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const rawGalleryItems: GalleryItem[] = [
    {
      src: "/images/IMG_6878.MP4",
      title: "Welcome to Lake N Trails (Official Intro)",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-2",
      rowSpan: "h-[300px] md:h-[450px]"
    },
    {
      src: "/images/IMG_6574.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6591.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6595.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6608.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6648.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6649.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6651.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6653.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6654.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260712_184521.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260715_191708.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6667.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6622.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260709_113356.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260709_152456.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260711_162821.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260711_170221.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260711_224443.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260712_104550.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260712_104825.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260712_113010.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260715_181522.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260718_170918.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260718_171843.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260718_201415.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260718_201428.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260719_095540.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260719_101718.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260719_103307.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260719_103315.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260719_105948.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260724_125325.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/20260724_190434.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/Dog birthday celebration/20260726_141031.webp",
      title: "Dog's Birthday Celebration",
      category: "Dog's Birthday",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/Dog birthday celebration/20260726_142225.webp",
      title: "Dog's Birthday Celebration",
      category: "Dog's Birthday",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/Dog birthday celebration/20260726_142329.webp",
      title: "Dog's Birthday Celebration",
      category: "Dog's Birthday",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/Dog birthday celebration/20260726_142353.webp",
      title: "Dog's Birthday Celebration",
      category: "Dog's Birthday",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9209.webp",
      title: "Lake N Trails Capture",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9215.webp",
      title: "Lakeside Swimming Pool & Palms",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9216.webp",
      title: "Lakeside Swimming Pool & Palms",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9217.webp",
      title: "Lakeside Swimming Pool & Palms",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9218.webp",
      title: "Lakeside Swimming Pool & Palms",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9223.webp",
      title: "Premium Lakeside Canopy Dinner",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9224.webp",
      title: "Premium Lakeside Canopy Dinner",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9227.webp",
      title: "Luxury Geodesic Dome Vibe",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9228.webp",
      title: "Luxury Geodesic Dome Vibe",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9229.webp",
      title: "Luxury Geodesic Dome Vibe",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9231.webp",
      title: "Luxury Geodesic Dome Vibe",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9232.webp",
      title: "Luxury Geodesic Dome Vibe",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9237.webp",
      title: "Palm sitout and lounge deck",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9245.webp",
      title: "Palm sitout and lounge deck",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9248.webp",
      title: "Lake N Trails Capture",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9254.webp",
      title: "Lake N Trails Capture",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/DVP_9272.webp",
      title: "Outdoor Hammock & Palm Vibe",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG-20260712-WA0152.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG-20260726-WA0037.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img11.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img12.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img13.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img14.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img15.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img16.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img2_hd.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img3.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img4.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img5.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img6.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img7.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img8.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/img9.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6569.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6572.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6576.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6578.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6580.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6582.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6586.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6593.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6594.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6596.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6597.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6600.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6601.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6602.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6603.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6605.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6607.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6612.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6614.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6620.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6634.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6639.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6642.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6643.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6645.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6652.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6655.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6660.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6663.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6664.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6665.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6666.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6672.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6673.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6675.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_6684.MOV",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_8338.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_8343.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_8376.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_8398.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_8399.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/IMG_8400.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/lakesideview2.webp",
      title: "Calm Waters of Adoshi Reservoir",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/resort_background_hd_4k.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/VID-20260719-WA0223.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/VID-20260726-WA0041.mp4",
      title: "Lakeside Vibe Video Tour",
      category: "Others",
      type: "video",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/WhatsApp Image 2026-05-25 at 8.22.49 PM (2).webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/WhatsApp Image 2026-05-25 at 8.22.50 PM (1).webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/WhatsApp Image 2026-05-25 at 8.22.50 PM (2).webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    {
      src: "/images/WhatsApp Image 2026-05-25 at 8.22.50 PM.webp",
      title: "Resort Landscape Snapshot",
      category: "Others",
      type: "image",
      colSpan: "md:col-span-1",
      rowSpan: "h-[300px] md:h-[350px]"
    },
    ...riderSpecialItems
  ];

  // Swap source assets for their compressed counterparts once, before filtering.
  const galleryItems: GalleryItem[] = rawGalleryItems.map((item) =>
    item.type === "video"
      ? { ...item, ...optimizedVideo(item.src) }
      : { ...item, src: optimizedImage(item.src) }
  );

  // Filtering Categories list
  const categories = [
    "All",
    "Photos",
    "Videos",
    "Riders Special",
    "Dog's Birthday",
  ];

  // Listen for global custom events to change filter categories dynamically
  // (e.g. from the top banner or an event card on another route).
  useEffect(() => {
    const applyFilter = (tag: string | null | undefined) => {
      if (!tag) return;
      setActiveCategory(tag);
      setVisibleCount(12);
      setActiveIdx(null);
    };

    const params = new URLSearchParams(window.location.search);
    applyFilter(params.get("filter"));

    const handleFilterEvent = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      applyFilter(customEvent.detail);
    };
    window.addEventListener("filter-gallery", handleFilterEvent);
    return () => window.removeEventListener("filter-gallery", handleFilterEvent);
  }, []);

  const viewerOpen = activeIdx !== null;
  // Fullscreen gallery viewer participates in the shared overlay lock.
  useEffect(() => {
    const dialog = viewer.current;
    if (!dialog) return;
    dialog.showModal();
    const release = acquireOverlay();
    return () => { dialog.close(); release(); };
  }, [viewerOpen]);

  // Apply filters
  const filteredItems = galleryItems.filter((item) => {
    if (activeCategory === "All") return true;
    if (activeCategory === "Photos") return item.type === "image";
    if (activeCategory === "Videos") return item.type === "video";
    return item.category === activeCategory;
  });

  const displayedItems = filteredItems.slice(0, visibleCount);



  // Navigation handlers for Lightbox
  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeIdx === null) return;
    setActiveIdx((activeIdx + 1) % filteredItems.length);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeIdx === null) return;
    setActiveIdx((activeIdx - 1 + filteredItems.length) % filteredItems.length);
  };

  return (
    <section id="gallery" className="relative w-full py-24 md:py-32 bg-[#030a16] overflow-hidden">
      {/* Background Soft Ambient Light */}
      <div className="absolute top-[30%] left-[20%] w-[450px] h-[450px] rounded-full bg-luxury-teal/5 blur-[130px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-sans tracking-[0.3em] text-sunset uppercase mb-3 block font-medium">
            Visual Storytelling
          </span>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-serif font-light text-white mb-6 uppercase tracking-wider">
            Resort <span className="text-glow-sunset italic font-normal text-sunset">Gallery</span>
          </h2>
          <p className="text-sand/80 text-sm md:text-base font-sans leading-relaxed">
            Step into the magical atmosphere of Lake N Trails Exotic Glamping. Explore our real drone footage and snaps highlighting beautiful sunsets, luxury glamping, poolside vibe stay, romantic weddings, and lakeside tables.
          </p>
        </div>

        {/* Filter Categories Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12 max-w-5xl mx-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setActiveCategory(cat);
                setVisibleCount(12); // Reset count on filter change
                setActiveIdx(null);
              }}
              className={`px-4 py-2 rounded-full text-[13px] font-sans font-semibold tracking-wide transition-all duration-300 border cursor-pointer ${
                activeCategory === cat
                  ? "bg-sunset border-sunset text-white shadow-lg shadow-sunset/15"
                  : "bg-[#030f26]/40 border-sand/15 text-sand hover:text-white hover:border-sunset/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Masonry Grid */}
        <motion.div 
          layout
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {displayedItems.map((item, idx) => (
              <motion.button type="button" aria-label={"Preview " + item.title}
                key={`${item.src}-${idx}`}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.5 }}
                className="md:col-span-1 h-[300px] md:h-[350px] rounded-2xl overflow-hidden glass-panel border border-sand/15 relative group cursor-pointer"
                onClick={() => setActiveIdx(idx)}
              >
                {/* Media Element */}
                {item.type === "video" ? (
                  <div className="absolute inset-0 w-full h-full">
                    {item.poster ? (
                      <CardImage
                        src={item.poster}
                        alt={item.title}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-[#030a16]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#030a16]/60 via-transparent to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center z-[3]">
                      <div className="w-12 h-12 rounded-full bg-sunset/80 backdrop-blur-sm flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-all duration-300">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <CardImage
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                  />
                )}

                {/* Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030a16]/90 via-[#030a16]/30 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500 z-[1] pointer-events-none" />
                <div className="absolute inset-0 border border-transparent group-hover:border-sunset/30 rounded-2xl transition-colors duration-500 z-[2] pointer-events-none" />

                {/* Hover content */}
                <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8 z-10 pointer-events-none">
                  <span className="text-[9px] font-sans uppercase tracking-[0.25em] text-sunset mb-1.5 opacity-0 group-hover:opacity-100 translate-y-3 group-hover:translate-y-0 transition-all duration-500 ease-out">
                    {item.category}
                  </span>
                  <h3 className="text-base font-serif font-light text-[#fcfbf7] opacity-0 group-hover:opacity-100 translate-y-3 group-hover:translate-y-0 transition-all duration-500 delay-75 ease-out">
                    {item.title}
                  </h3>
                  
                  {/* Maximize / Preview Icon */}
                  <div className="absolute top-6 right-6 w-8 h-8 rounded-full glass-panel border border-sand/20 flex items-center justify-center text-white/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-auto">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </div>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>

          {displayedItems.length === 0 && (
            <div className="col-span-full rounded-2xl glass-panel border border-sand/15 px-6 py-16 text-center">
              <p className="font-serif text-2xl font-light text-white">
                No media in this category yet
              </p>
              <p className="mx-auto mt-2 max-w-md font-sans text-xs leading-relaxed text-sand/60">
                New snaps and videos are added regularly. Explore the full
                gallery in the meantime.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("All");
                  setVisibleCount(12);
                  setActiveIdx(null);
                }}
                className="mt-6 rounded-full bg-sunset px-6 py-3 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#fd5e53] cursor-pointer"
              >
                View all media
              </button>
            </div>
          )}
        </motion.div>

        {/* Load More Button */}
        {filteredItems.length > visibleCount && (
          <div className="flex justify-center mt-12">
            <button
              onClick={() => setVisibleCount((prev) => Math.min(prev + 12, filteredItems.length))}
              className="px-8 py-3.5 rounded-full bg-[#fcfbf7] text-black hover:bg-sunset hover:text-white text-[15px] font-sans tracking-wide font-medium transition-all duration-300 shadow-xl cursor-pointer hover:-translate-y-0.5"
            >
              View More Snaps
            </button>
          </div>
        )}
      </div>

      {/* Lightbox / Fullscreen Modal */}
      <AnimatePresence>
        {activeIdx !== null && filteredItems[activeIdx] && (
          <dialog ref={viewer} aria-label="Gallery preview" onCancel={() => setActiveIdx(null)} className="fixed inset-0 w-screen h-dvh max-w-none max-h-none bg-transparent z-[99999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-black/95 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveIdx(null)}
            />

            {/* Content box */}
            <motion.div
              className="w-full max-w-5xl aspect-video md:aspect-[16/9] relative z-10 flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", damping: 30 }}
            >
              {/* Media viewer */}
              {filteredItems[activeIdx].type === "video" ? (
                <video
                  src={filteredItems[activeIdx].src}
                  poster={filteredItems[activeIdx].poster}
                  controls
                  autoPlay
                  preload="metadata"
                  muted={!/img[-_]6878/i.test(filteredItems[activeIdx].src)}
                  onVolumeChange={(e) => {
                    const video = e.currentTarget;
                    if (!/img[-_]6878/i.test(video.src)) {
                      video.muted = true;
                      video.volume = 0;
                    }
                  }}
                  className="w-full h-full object-contain max-h-[80vh] rounded-2xl shadow-2xl bg-black"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element -- native lightbox preserves arbitrary source dimensions */
                <img
                  src={filteredItems[activeIdx].src}
                  alt={filteredItems[activeIdx].title}
                  className="w-full h-full object-contain max-h-[80vh] rounded-2xl shadow-2xl"
                />
              )}

              {/* Top Banner Info */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-center w-[70%] md:left-4 md:-translate-x-0 md:text-left md:w-auto glass-panel py-2 px-3 md:px-4 rounded-xl border border-sand/15 bg-black/50 backdrop-blur-sm">
                <span className="text-[9px] md:text-[10px] font-sans uppercase tracking-[0.2em] text-sunset font-semibold block">
                  {filteredItems[activeIdx].category}
                </span>
                <h3 className="text-xs md:text-base font-serif font-light text-white leading-normal">
                  {filteredItems[activeIdx].title}
                </h3>
              </div>

              {/* Close Button */}
              <button
                onClick={() => setActiveIdx(null)}
                className="absolute top-4 right-4 text-white/70 hover:text-sunset transition-colors duration-300 p-2.5 glass-panel rounded-full border border-sand/20 cursor-pointer bg-black/40 backdrop-blur-sm z-50"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Navigation Left / Right */}
              <button
                onClick={handlePrev}
                className="absolute left-4 p-3.5 glass-panel rounded-full border border-sand/20 text-white/70 hover:text-sunset hover:border-sunset transition-all cursor-pointer bg-black/40 backdrop-blur-sm z-50"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handleNext}
                className="absolute right-4 p-3.5 glass-panel rounded-full border border-sand/20 text-white/70 hover:text-sunset hover:border-sunset transition-all cursor-pointer bg-black/40 backdrop-blur-sm z-50"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </motion.div>
          </dialog>
        )}
      </AnimatePresence>
    </section>
  );
}
