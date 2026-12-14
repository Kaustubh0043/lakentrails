"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function PageBack() {
  const router = useRouter();
  function goBack() {
    // Navigation API history is scoped to the current origin. Older browsers
    // can also arrive by client-side routing without updating document.referrer.
    const navigation = (window as Window & { navigation?: { canGoBack: boolean } }).navigation;
    const initial = performance.getEntriesByType("navigation")[0]?.name;
    const internal = navigation?.canGoBack ?? (history.length > 1 && (
      document.referrer.startsWith(location.origin + "/") ||
      (initial && new URL(initial).pathname !== location.pathname)
    ));
    if (internal) router.back();
    else router.replace("/");
  }

  return (
    <button type="button" onClick={goBack}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#C6A66B]/50 bg-[#091425]/90 px-4 text-sm font-semibold text-[#E8CF99] transition-colors hover:border-[#E8CF99] hover:bg-[#16243a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8CF99]">
      <ArrowLeft size={18} aria-hidden="true" /> Back
    </button>
  );
}
