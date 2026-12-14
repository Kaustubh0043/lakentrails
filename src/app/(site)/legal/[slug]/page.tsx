import PageBack from "@/components/layout/PageBack";
import { createPageMetadata } from "@/lib/pageMetadata";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { email, phone, emailLink, getPolicy, params, policyUrl, publicationDates, statusLabel } from "@/lib/legal";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return params(); }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const policy = getPolicy(slug);
  if (!policy) notFound();
  return { ...createPageMetadata({ title: policy.title + " | Lake N Trails", description: statusLabel(policy) + " · Read or download the Lake N Trails " + policy.title + ".", path: policyUrl(slug) }), robots: { index: !!publicationDates(policy) } };
}

export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  const policy = getPolicy(slug);
  if (!policy) notFound();
  const dates = publicationDates(policy);
  return (
    <article className="mx-auto max-w-3xl px-6 pb-24 pt-40 md:pt-48 text-base leading-7 text-slate-200">
      <PageBack />
      <h1 className="font-serif text-4xl sm:text-6xl text-white mt-7 mb-5 text-balance">{policy.title}</h1>
      {dates ? <dl className="mb-6 flex flex-wrap gap-x-10 gap-y-3">
        {dates.map(date => <div key={date.label}>
          <dt className="text-sm font-medium tracking-wide text-[#E8CF99]">{date.label}</dt>
          <dd><time dateTime={date.iso}>{date.text}</time></dd>
        </div>)}
      </dl> : <p className="mb-6 text-sm font-medium tracking-wide text-[#E8CF99]">{statusLabel(policy)}</p>}
      <a href={policyUrl(slug) + "/pdf"} download className="inline-flex gap-3 items-center rounded-full border border-[#C6A66B] px-5 py-2 text-[#E8CF99] hover:bg-white/10">
        <Download size={18} /> Download PDF
      </a>
      {policy.sections.map(section => (
        <section key={section.category} className="mt-10 space-y-4 border-t border-white/10 pt-6">
          <h2 className="font-serif text-3xl text-[#E8CF99]">{section.category}</h2>
          {section.items.map(text => <p key={text}>{text}</p>)}
        </section>
      ))}
      <aside className="mt-10 rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
        <h2 className="text-xl text-[#E8CF99]">Lake N Trails guest support</h2>
        <a href={"mailto:" + email} className="block break-all underline">{email}</a>
        <a href="tel:+917058434645" className="block underline">{phone}</a>
        <div className="flex flex-wrap gap-x-5 gap-y-3 text-[#E8CF99] underline">
          <a href={emailLink("Guest complaint")}>Email a complaint</a>
          <a href={emailLink("Privacy request")}>Request privacy assistance</a>
          <a href={emailLink("Stop marketing")}>Withdraw marketing consent</a>
        </div>
      </aside>
    </article>
  );
}
