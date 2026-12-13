import Image from "next/image";

export default function TrailMateLogo() {
  return (
    <span aria-hidden="true" className="relative block size-full">
      <Image src="/images/trailmate.svg" alt="" width={64} height={64} unoptimized className="size-full" />
      {/* Neutralize the asset's green indicator until service health is known. */}
      <span className="absolute left-[80%] top-[18.75%] size-[13.5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e8cf99]" />
    </span>
  );
}
