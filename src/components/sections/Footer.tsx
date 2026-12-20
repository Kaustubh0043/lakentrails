import Image from "next/image";
import Link from "next/link";
import { SettingsButton } from "@/components/layout/CookieSettings";
import { policies, email, phone, emailLink, policyUrl } from "@/lib/legal";

const heading = "mb-5 text-[21px] font-festive-display font-semibold text-[#E8CF99]";
const links = "flex flex-col items-start gap-3 [&_a:hover]:text-[#E8CF99]";
const pages = ["Home", "About", "Experiences", "Packages", "Events", "Gallery", "Contact"];

export default function Footer() {
  return (
    <footer className="relative border-t border-[#C6A66B]/30 bg-linear-to-br from-[#0b1c23] to-[#020612] text-slate-200 text-[15px] leading-relaxed">
      <div className="mx-auto max-w-7xl px-6 sm:px-12 pt-16 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.15fr_0.65fr_1.2fr_1fr] lg:gap-8">
          <div>
            <Link href="/" className="flex items-center gap-3 text-xl tracking-widest font-serif text-white">
              <Image src="/images/logo.webp" width={56} height={56} alt="" className="rounded-full" />
              LAKE N TRAILS
            </Link>
            <p className="my-5 max-w-xs">Lakeside glamping, outdoor adventures and celebrations beside Adoshi Dam in Khopoli.</p>
            <address className="not-italic text-slate-300 mb-4">Adoshi Dam, Mandad Atkargaon,<br />Khopoli 410203, India</address>
            <a href="https://www.instagram.com/lakentrails/" target="_blank" rel="noopener noreferrer" className="text-[#E8CF99]">Instagram · @lakentrails</a>
          </div>
          <nav aria-label="Explore">
            <h2 className={heading}>Explore</h2>
            <div className={links}>
              {pages.map(name => <Link key={name} href={name === "Home" ? "/" : "/" + name.toLowerCase()}>{name}</Link>)}
              <a href="/images/brochure.pdf" target="_blank" rel="noopener">Brochure</a>
              <Link href="/book">Book a stay</Link>
            </div>
          </nav>
          <nav aria-label="Policies">
            <h2 className={heading}>Policies &amp; guest safety</h2>
            <div className={links}>
              {policies.map(p => <Link key={p.slug} prefetch={false} href={policyUrl(p.slug)}>{p.title}</Link>)}
            </div>
          </nav>
          <div>
            <h2 className={heading}>Guest support</h2>
            <div className={links}>
              <a href="tel:+917058434645">{phone}</a>
              <a href="tel:+919769040883">+91 97690 40883</a>
              <a className="break-all" href={"mailto:" + email}>{email}</a>
              <a href="https://wa.me/917058434645" target="_blank" rel="noopener noreferrer">WhatsApp reservations</a>
              <div className="border-t border-white/15 w-full my-2" />
              <a href={emailLink("Guest complaint")}>Submit a grievance</a>
              <a href={emailLink("Privacy request")}>Privacy rights request</a>
              <a href={emailLink("Stop marketing")}>Withdraw marketing consent</a>
              <SettingsButton />
              <div id="christmas-snow-control" className="empty:hidden" />
            </div>
          </div>
        </div>
        <p className="mt-10 pt-5 pr-16 lg:pr-0 border-t border-white/15 text-sm text-slate-300">© {new Date().getFullYear()} Lake N Trails Exotic Glamping. All rights reserved.</p>
      </div>
    </footer>
  );
}
