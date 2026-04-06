import { SolvedList } from "@/components/solved-list";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function SolvedPage() {
  await requireAuthenticatedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Solved Questions</h1>
        <p className="text-muted-foreground">
          Questions you&apos;ve already completed
        </p>
      </div>
      <SolvedList />
    </div>
  );
}
