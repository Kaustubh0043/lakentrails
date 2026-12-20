import Image from "next/image";

export interface Owner {
  photo: string;
  name: string;
  designation: string;
  introduction: string;
  foundingStory: string;
  philosophy: string;
  vision: string;
  links?: { label: string; href: string }[];
}

// Only supply a client-approved profile. Partial records stay private.
export default function OwnerProfile({ owner }: { owner?: Owner }) {
  if (!owner) return null;
  const { photo, name, designation, introduction, foundingStory, philosophy, vision, links } = owner;
  if (![photo, name, designation, introduction, foundingStory, philosophy, vision].every(value => value?.trim())) return null;

  return (
    <section className="grid items-center gap-8 py-16 md:grid-cols-[1fr_2fr]">
      <Image src={photo} alt={name} width={640} height={800} loading="lazy" className="aspect-[4/5] rounded-2xl object-cover" />
      <div className="space-y-4 text-base text-sand">
        <p className="font-semibold text-sunset">{designation}</p>
        <h2 className="text-white">{name}</h2>
        {[introduction, foundingStory, philosophy, vision].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {links?.filter(link => link.href.startsWith("https://")).map(link => (
          <a key={link.href} className="mr-5 inline-block py-3 underline" href={link.href}>{link.label}</a>
        ))}
      </div>
    </section>
  );
}
