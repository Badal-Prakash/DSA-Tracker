import { BookmarkedList } from "@/components/bookmarked-list";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function BookmarksPage() {
  await requireAuthenticatedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bookmarks</h1>
        <p className="text-muted-foreground">
          Problems you&apos;ve saved for later
        </p>
      </div>
      <BookmarkedList />
    </div>
  );
}
