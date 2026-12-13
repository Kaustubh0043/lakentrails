export default function PageHeader({
  eyebrow,
  title,
  accent,
  description,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  description?: string;
}) {
  return (
    <section className="relative w-full overflow-hidden border-b border-sand/5 bg-[#030a16] pb-14 pt-36 md:pb-20 md:pt-44">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[640px] -translate-x-1/2 rounded-full bg-sunset/6 blur-[140px]" />
      <div className="pointer-events-none absolute -right-24 top-24 h-[300px] w-[300px] rounded-full bg-luxury-teal/6 blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-4xl px-6 text-center md:px-12">
        <span className="mb-3 block font-sans text-[11px] font-semibold uppercase tracking-[0.3em] text-sunset">
          {eyebrow}
        </span>
        <h1 className="font-serif text-[clamp(34px,5vw,62px)] font-light leading-[1.05] text-white">
          {title}{" "}
          {accent && (
            <span className="italic text-glow-sunset text-sunset">{accent}</span>
          )}
        </h1>
        {description && (
          <p className="mx-auto mt-5 max-w-2xl font-sans text-sm leading-relaxed text-sand/70 md:text-base">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
