"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { measure } from "@/lib/management/metrics";

export default function VisitMetrics() {
  const path = usePathname();
  const last = useRef("");
  useEffect(()=>{
    if (path.startsWith("/admin") || last.current === path) return;
    last.current = path;
    measure("view");
    try {
      const day = new Date(Date.now()+19800000).toISOString().slice(0,10);
      if (sessionStorage.getItem("lnt-visit") !== day) {
        sessionStorage.setItem("lnt-visit",day);
        measure("visit");
      }
    } catch { /* No persistent visitor identifiers. */ }
  },[path]);
  useEffect(()=>{
    function click(e: MouseEvent) {
      const a = e.target instanceof Element && e.target.closest("a");
      if (a && ["wa.me","api.whatsapp.com","web.whatsapp.com"].includes(a.hostname)) measure("whatsapp");
    }
    document.addEventListener("click",click,true);
    return ()=>document.removeEventListener("click",click,true);
  },[]);
  return <span hidden data-approved-metrics />;
}
