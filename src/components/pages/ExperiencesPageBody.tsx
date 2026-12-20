"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Gamepad2, Kayak, Motorbike, TentTree, Utensils, WavesLadder } from "lucide-react";
import PageCta from "@/components/layout/PageCta";
import { useSiteActions } from "@/components/layout/SiteActions";
import CardImage from "@/components/sections/CardImage";
import styles from "./Shoreline.module.css";

const experiences = [
  {
    category: "Lakeside experiences", Icon: Kayak, title: "Out on Adoshi Lake",
    image: "/media/cards/kayaking.webp", alt: "Paddlers on the lake below the hills",
    copy: "Take a kayak or rowboat out on the lake, then watch the sun drop behind the Sahyadris from the gazebo. Paddling depends on the weather and requires a life jacket.",
    detail: "Kayaking may cost extra. Check your package before booking.",
    action: "Book a sunset stay", booking: "camping",
  },
  {
    category: "Relaxation & leisure", Icon: WavesLadder, title: "An afternoon by the pool",
    image: "/images/img3.webp", alt: "Palm trees framing the pool and the lake beyond",
    copy: "From the infinity pool you can look across the lake to the mountains. Take a swim, then settle into a lounger on the palm-lined deck with a cool drink.",
    action: "Book a pool stay", booking: "pool-party",
  },
  {
    category: "Food & dining", Icon: Utensils, title: "A table by the water",
    image: "/images/IMG_6645.webp", alt: "Food served beside the water at Lake N Trails",
    copy: "Come for high tea while the ridges are still in sunlight. Stay for local dishes and fresh fruit mocktails in the open air, with the reservoir in view.",
    action: "Reserve a table", booking: "camping",
  },
  {
    category: "Entertainment & celebrations", Icon: TentTree, title: "Bonfire nights & glamping",
    image: "/images/img15.webp", alt: "Twilight on the palm-lined shore",
    copy: "Gather for marshmallows and acoustic music by the bonfire, then stargaze from the deck. Waterproof tents have bedding, solar lighting and access to modern restrooms. Pets are welcome.",
    detail: "See individual events for open-air movies, DJ nights and karaoke.",
    action: "Book a camping stay", booking: "camping",
  },
  {
    category: "Adventure & outdoors", Icon: Motorbike, title: "The weekend breakfast ride",
    image: "/media/cards/riders.webp", alt: "The resort’s weekend riders’ gathering",
    copy: "Ride the winding roads to Adoshi Dam solo or with your group. Park in the secure bike area and meet other riders on the lawns for a complimentary breakfast buffet with regional favourites, tea and coffee.",
    action: "Register for the ride", booking: "day-outing",
  },
  {
    category: "Family activities", Icon: Gamepad2, title: "A little friendly competition",
    image: "/media/cards/games.webp", alt: "Table tennis under the covered games pavilion",
    copy: "Start a family table tennis match or head outside for games together. For a quieter afternoon, take a walk along the nature trails and look for a favourite photo spot.",
    action: "Compare packages", href: "/packages",
  },
];

export default function ExperiencesPageBody() {
  const { openBooking } = useSiteActions();
  return (
    <>
      <section className={styles.hero}>
        <picture className="absolute inset-0">
          <source type="image/avif" srcSet="/media/cards/adoshi.avif" />
          <Image src="/media/cards/adoshi.webp" alt="Adoshi Lake between green mountain slopes" fill sizes="100vw" fetchPriority="high" loading="eager" className="object-cover" />
        </picture>
        <div className={styles.shade} />
        <div className={styles.wrap}>
          <p className={styles.eyebrow}>Khopoli · Maharashtra</p>
          <h2 className={styles.title}>A day on<br /><em>the lake</em></h2>
          <p className="mt-6 max-w-md text-base font-medium leading-relaxed text-white/95 md:text-lg">
            Paddle out on Adoshi Lake, linger over tea on the shore and spend the evening beside a bonfire.
          </p>
          <a className={styles.button} href="#activities">Explore experiences <ArrowDown size={18} /></a>
        </div>
      </section>
      <section id="activities" className={styles.wrap}>
        <div className="pb-9 pt-16 md:pt-20">
          <p className={styles.eyebrow}>Things to do</p>
          <h2 className="mt-3">Choose your pace</h2>
        </div>
        <div className="grid gap-7 pb-20 md:grid-cols-2 xl:grid-cols-3 xl:gap-8">
          {experiences.map(({ title, category, image, alt, Icon, copy, detail, href, booking, action }) => (
            <article key={title} className={styles.card}>
              <div className="relative aspect-[4/3] overflow-hidden">
                <CardImage src={image} alt={alt} className="absolute inset-0 size-full object-cover" loading="lazy" margin="0px" />
              </div>
              <div className="flex flex-1 flex-col items-start p-5 lg:p-6">
                <p className={styles.eyebrow}><Icon size={19} />{category}</p>
                <h3 className="mt-4 text-xl lg:text-2xl">{title}</h3>
                <p className="mt-3 text-base font-medium leading-relaxed text-sand/95">{copy}</p>
                {detail && <p className="mt-3 text-[15px] leading-relaxed text-sand/85">{detail}</p>}
                <div className="mt-auto pt-5">
                  {href ? <Link className={styles.link} href={href}>{action}<ArrowUpRight size={18} /></Link> :
                    <button className={styles.link} onClick={() => openBooking(booking)}>{action}<ArrowUpRight size={18} /></button>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <PageCta experience="camping" title="Build your own lakeside day" description="Tell us your dates and group size. Our team can help you plan a day visit or an overnight stay." />
    </>
  );
}
