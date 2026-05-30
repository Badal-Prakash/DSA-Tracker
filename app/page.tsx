import { redirect } from "next/navigation";
import { getCurrentUserFromCookieStore } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUserFromCookieStore();

  redirect(user ? "/dashboard" : "/login");
}
