import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/adminAuth";
import SignIn from "./SignIn";

export default async function Login() {
  if (await currentAdmin()) redirect("/admin");
  return <SignIn />;
}
