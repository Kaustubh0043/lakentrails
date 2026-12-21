import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/adminAuth";
import Dashboard from "./Dashboard";

export default async function AdminPage() {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login");
  return <Dashboard role={user.role} email={user.email} />;
}
