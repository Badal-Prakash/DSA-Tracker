import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUserFromCookieStore } from "@/lib/auth";

export default async function SignupPage() {
  const user = await getCurrentUserFromCookieStore();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-muted/40 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight">Create your DSA Tracker</h1>
          <p className="mt-2 text-muted-foreground">
            Start saving your solved problems, bookmarks, and notes.
          </p>
        </div>
        <AuthForm mode="signup" />
      </div>
    </div>
  );
}
