import { NotesHub } from "@/components/notes-hub";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function NotesPage() {
  await requireAuthenticatedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Notes Hub</h1>
        <p className="text-muted-foreground">
          Search everything you’ve written and export it whenever you need.
        </p>
      </div>
      <NotesHub />
    </div>
  );
}
