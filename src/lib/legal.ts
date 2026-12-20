import bundle from "./bookingPolicies.json";

export const { policies, email, phone, marketing } = bundle;
export type Policy = typeof policies[number];
type Publication = Pick<Policy, "approved" | "publicationDate" | "effectiveDate" | "lastUpdated">;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
function validDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
export function publicationDates({ approved, publicationDate, effectiveDate, lastUpdated }: Publication) {
  if (approved !== true || !validDate(publicationDate) || !validDate(effectiveDate) || !validDate(lastUpdated)) return null;
  return [
    { label: "Published", iso: publicationDate, text: dateFormat.format(new Date(publicationDate)) },
    { label: "Effective date", iso: effectiveDate, text: dateFormat.format(new Date(effectiveDate)) },
    { label: "Last updated", iso: lastUpdated, text: dateFormat.format(new Date(lastUpdated)) },
  ];
}
export const statusLabel = (p: Publication) => publicationDates(p)
  ?.map(date => date.label + "  " + date.text).join("     ·     ") ?? "Draft – Pending Resort Approval";
export const policyUrl = (slug: string) => "/legal/" + slug;
export const emailLink = (subject: string) => "mailto:" + email + "?subject=" + encodeURIComponent(subject);
export const params = () => policies.map(({slug}) => ({slug}));
export const getPolicy = (slug: string) => policies.find(p => p.slug === slug);
