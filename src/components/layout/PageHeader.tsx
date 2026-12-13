/** Keep a page-level heading for assistive technology and clear the fixed nav.
 * The opening section supplies the visible heading and its own top padding.
 */
export default function PageHeader({ title }: { title: string }) {
  return (
    <div className="pt-16 md:pt-10">
      <h1 className="sr-only">{title}</h1>
    </div>
  );
}
