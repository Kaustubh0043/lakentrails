"use client";
import { usePathname } from "next/navigation";

export default function SiteShell({ admin, children }: { admin: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname();
  return path === "/admin" || path.startsWith("/admin/") ? admin : children;
}
