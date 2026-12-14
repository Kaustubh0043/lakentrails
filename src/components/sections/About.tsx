import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarHeart, Car, Flame, Kayak, MapPin, Music, PawPrint, Sunrise, TentTree } from "lucide-react";
import OwnerProfile from "../pages/OwnerProfile";
import styles from "../pages/Shoreline.module.css";

export default function About() {
  const amenities = [
    {
      icon: <Kayak className="w-5 h-5 text-sunset" />,
      title: "Kayaking & Boating",
      desc: "Chart your path across the quiet ripples of Adoshi lake.",
    },
    {
      icon: <Flame className="w-5 h-5 text-sunset" />,
      title: "Bonfire & Camping",
      desc: "Gather under a velvet sky for stories, warmth, and acoustic tunes.",
    },
    {
      icon: <Music className="w-5 h-5 text-sunset" />,
      title: "DJ Nights & Rain Dance",
      desc: "Electrify your senses with lakeside club beats and vibrant rain parties.",
    },
    {
      icon: <CalendarHeart className="w-5 h-5 text-sunset" />,
      title: "Custom Group Events",
      desc: "Host breathtaking birthday celebrations, reunions, and family get-togethers.",
    },
    {
      icon: <PawPrint className="w-5 h-5 text-sunset" />,
      title: "Pet-Friendly Stay",
      desc: "Bring your furry family members along for the outdoor adventures.",
    },
    {
      icon: <MapPin className="w-5 h-5 text-sunset" />,
      title: "Prime Location",
      desc: "Easily accessible sanctuary nestled in Khopoli, Maharashtra.",
    },
  ];

  return (
    <div id="about" className={styles.wrap}>
      <section className={`${styles.story} grid items-center gap-9 pt-20 pb-16 md:grid-cols-2 md:gap-12 md:pt-28 md:pb-24`}>
        <div>
          <p className={styles.eyebrow}><MapPin size={17} /> Adoshi Dam · Khopoli</p>
          <h2 className={styles.title}>Life by<br /><em>the water</em></h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#fff5e6]">
            At Lake N Trails Exotic Glamping, the Sahyadri hills rise just beyond the water. The view changes with the light, from the first swim to the last cup of tea.
          </p>
          <p className="mt-4 max-w-lg font-medium leading-relaxed text-sand">
            Our Bali-inspired resort sits beside Adoshi Dam in Maharashtra. Spend the day among the palms, bring your dog to the shoreline lawns or settle into a glamping tent for a night under the stars.
          </p>
          <Link href="/experiences" className={styles.button}>Explore experiences <ArrowUpRight size={18} /></Link>
        </div>
        <figure className="relative overflow-hidden rounded-[26px] border border-sand/15">
          <Image src="/images/WhatsApp Image 2026-05-25 at 8.22.49 PM (2).webp" width={1200} height={1600} fetchPriority="high" loading="eager" alt="The hills reflected in the water at Adoshi Dam" className="aspect-[5/4] w-full object-cover md:aspect-[4/5]" />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#030a16]/90 to-transparent p-6 pt-14 text-sm font-semibold">Adoshi Lake · Khopoli</figcaption>
        </figure>
      </section>

      <section id="purpose" className="grid gap-9 border-y border-sand/15 py-12 md:grid-cols-2 md:gap-16 md:py-16">
        <div>
          <h2 className="flex items-center gap-4"><Sunrise className="text-sunset" size={30} />Our vision</h2>
          <p className="mt-4 text-base font-medium leading-relaxed text-sand">A lakeside retreat where a quiet afternoon in nature and a celebration with friends can share the same shoreline.</p>
        </div>
        <div>
          <h2 className="flex items-center gap-4"><TentTree className="text-sunset" size={30} />Our mission</h2>
          <p className="mt-4 text-base font-medium leading-relaxed text-sand">To make outdoor stays comfortable at the water’s edge, with furnished tents, lakeside meals and activities for families and groups.</p>
        </div>
      </section>
      <OwnerProfile />
      <section className="py-16 md:py-24">
        <p className={styles.eyebrow}>At the resort</p>
        <h2 className="mt-3">From paddles to bonfires</h2>
        <div className="mt-8 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {amenities.map(({ icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4 border-t border-sand/15 pt-6">
              <span className="rounded-xl bg-sunset/10 p-3">{icon}</span>
              <div>
                <h3 className="text-lg">{title}</h3>
                <p className="mt-2 text-base font-medium leading-relaxed text-sand">{desc}</p>
              </div>
            </div>
          ))}
        </div>
        <Link href="/packages" className={styles.button}>Compare packages <ArrowUpRight size={18} /></Link>
      </section>
      <section className="grid items-center gap-6 rounded-2xl border border-sand/15 bg-[#091424] p-6 md:grid-cols-2 md:p-9">
        <div>
          <p className={styles.eyebrow}><Car size={20} />By road</p>
          <h2 className="my-3">Getting here</h2>
          <p className="text-base text-sand">Adoshi Dam, Mandad Atkargaon, Khopoli 410203</p>
          <Link href="/contact" className={styles.link}>Contact &amp; directions <ArrowUpRight size={18} /></Link>
        </div>
        <ul className="divide-y divide-sand/15 text-base font-medium">
          {[["Lonavala", "25 km · 30 min"], ["Mumbai", "80 km · 1.5 hr"], ["Pune", "90 km · 1.5 hr"]].map(([city, trip]) => (
            <li key={city} className="flex flex-wrap justify-between gap-2 py-3"><span>{city}</span><span className="text-sand">~ {trip}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
