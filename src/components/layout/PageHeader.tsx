import PageBack from "./PageBack";

/** Keep a page-level heading for assistive technology and clear the fixed nav.
 * The opening section supplies the visible heading and its own top padding.
 */
export default function PageHeader({ title }: { title: string }) {
  return (
    <div className="pt-24 md:pt-20">
      <div className="absolute top-[120px] md:top-32 inset-x-5 z-10 mx-auto max-w-[1160px]">
        <PageBack />
      </div>
      <h1 className="sr-only">{title}</h1>
    </div>
  );
}
