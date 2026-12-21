import { redirect } from "next/navigation";
import { checkPreviewAdmin, currentAdmin } from "@/lib/adminAuth";
import SignIn from "./SignIn";

export default async function Login() {
  if (await currentAdmin()) redirect("/admin");
  await checkPreviewAdmin();
  return <SignIn />;
}
