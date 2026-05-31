import { RevisionBoard } from "@/components/revision-board";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function RevisionPage() {
  await requireAuthenticatedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Revision Workspace</h1>
        <p className="text-muted-foreground">
          Attempted, saved, and due-for-review problems organized into one place.
        </p>
      </div>
      <RevisionBoard />
    </div>
  );
}
