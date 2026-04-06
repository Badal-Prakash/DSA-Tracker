"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Star, NotebookPen, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AUTH_USER_QUERY_KEY, useAuthUser } from "@/hooks/use-auth-user";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn, difficultyClasses } from "@/lib/utils";
import { fetchJson } from "@/lib/client-fetch";
import { getProgressQueryKey, getStatsQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface ProblemCardProps {
  problem: Problem;
  progress?: Progress | null;
}

type ProgressUpdate = {
  solved?: boolean;
  bookmarked?: boolean;
  notes?: string;
};

export function ProblemCard({ problem, progress }: ProblemCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user } = useAuthUser();
  const progressQueryKey = getProgressQueryKey(user?.id);
  const statsQueryKey = getStatsQueryKey(user?.id);

  const [isSolved, setIsSolved] = useState(progress?.solved || false);
  const [isBookmarked, setIsBookmarked] = useState(progress?.bookmarked || false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteText, setNoteText] = useState(progress?.notes || "");
  const [isSavingNote, setIsSavingNote] = useState(false);

  useEffect(() => {
    setIsSolved(progress?.solved || false);
    setIsBookmarked(progress?.bookmarked || false);
    setNoteText(progress?.notes || "");
  }, [progress]);

  // Fetch all bookmarked problems for the Bookmarks tab
  const { data: allProgress = [] } = useQuery<Progress[]>({
    queryKey: progressQueryKey,
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: notesOpen && Boolean(user?.id),
  });

  const { data: allProblems = [] } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
    enabled: notesOpen,
  });

  const bookmarkedProblems = allProgress
    .filter((p) => p.bookmarked)
    .map((p) => ({
      progress: p,
      problem: allProblems.find(
        (prob) => prob._id?.toString() === p.problemId?.toString()
      ),
    }))
    .filter((x) => x.problem);

  const notedProblems = allProgress
    .filter((p) => p.notes && p.notes.trim().length > 0)
    .map((p) => ({
      progress: p,
      problem: allProblems.find(
        (prob) => prob._id?.toString() === p.problemId?.toString()
      ),
    }))
    .filter((x) => x.problem);

  const updateProgress = useMutation({
    mutationFn: async (updates: ProgressUpdate) => {
      return fetchJson<Progress>(
        `/api/progress/${problem._id}`,
        "Failed to update progress",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        },
      );
    },
    onMutate: async (updates: ProgressUpdate) => {
      await queryClient.cancelQueries({ queryKey: progressQueryKey });

      const previousProgress = queryClient.getQueryData<Progress[]>(progressQueryKey) ?? [];
      const existingProgress = previousProgress.find(
        (item) => item.problemId?.toString() === problem._id?.toString(),
      );

      const optimisticProgress: Progress = existingProgress
        ? {
            ...existingProgress,
            ...updates,
            updatedAt: new Date().toISOString(),
          }
        : {
            _id: problem._id,
            problemId: problem._id,
            solved: updates.solved ?? false,
            bookmarked: updates.bookmarked ?? false,
            notes: updates.notes ?? "",
            updatedAt: new Date().toISOString(),
          };

      queryClient.setQueryData<Progress[]>(progressQueryKey, (current = []) => {
        const hasExistingProgress = current.some(
          (item) => item.problemId?.toString() === problem._id?.toString(),
        );

        if (!hasExistingProgress) {
          return [...current, optimisticProgress];
        }

        return current.map((item) =>
          item.problemId?.toString() === problem._id?.toString()
            ? optimisticProgress
            : item,
        );
      });

      return { previousProgress };
    },
    onSuccess: (updatedProgress: Progress) => {
      queryClient.setQueryData<Progress[]>(progressQueryKey, (current = []) => {
        const hasExistingProgress = current.some(
          (item) => item.problemId?.toString() === updatedProgress.problemId?.toString(),
        );

        if (!hasExistingProgress) {
          return [...current, updatedProgress];
        }

        return current.map((item) =>
          item.problemId?.toString() === updatedProgress.problemId?.toString()
            ? updatedProgress
            : item,
          );
      });

      queryClient.invalidateQueries({ queryKey: statsQueryKey });
    },
    onError: (_error, _updates, context) => {
      if (context?.previousProgress) {
        queryClient.setQueryData(progressQueryKey, context.previousProgress);
      }

      const description =
        _error instanceof Error ? _error.message : "Failed to update progress";

      if (description.toLowerCase().includes("unauthorized")) {
        queryClient.setQueryData(AUTH_USER_QUERY_KEY, null);
        queryClient.removeQueries({ queryKey: ["progress"] });
        queryClient.removeQueries({ queryKey: ["stats"] });
        router.push("/login");
        router.refresh();
      }

      toast({ title: "Error", description, variant: "destructive" });
    },
  });

  const handleSolvedChange = (checked: boolean) => {
    setIsSolved(checked);
    updateProgress.mutate({ solved: checked });
  };

  const handleBookmark = () => {
    const newBookmarked = !isBookmarked;
    setIsBookmarked(newBookmarked);
    updateProgress.mutate({ bookmarked: newBookmarked });
  };

  const handleSaveNote = async () => {
    setIsSavingNote(true);
    try {
      await updateProgress.mutateAsync({ notes: noteText });
      toast({ title: "Note saved!", description: "Your note has been saved." });
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <>
      <div className="group overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5">
        <div className="flex items-start gap-4">
          <Checkbox
            checked={isSolved}
            onCheckedChange={handleSolvedChange}
            className="mt-1"
          />

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <h3 className="font-semibold text-lg leading-tight truncate">
                  {problem.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {problem.topic} • {problem.companies.join(", ") || "General prep"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                  difficultyClasses[problem.difficulty]
                )}>
                  {problem.difficulty}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {problem.companies.map((company) => (
                <span
                  key={company}
                  className="inline-flex rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium"
                >
                  {company}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBookmark}
                className={cn("h-9 px-3", isBookmarked && "text-yellow-600 dark:text-yellow-400")}
              >
                <Star className={cn("h-4 w-4", isBookmarked && "fill-current")} />
                <span className="ml-2">Bookmark</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className={cn("h-9 px-3", progress?.notes && "text-blue-600 dark:text-blue-400")}
                onClick={() => setNotesOpen(true)}
              >
                <NotebookPen className="h-4 w-4" />
                <span className="ml-2">Notes</span>
              </Button>

              <Button
                variant="default"
                size="sm"
                className="h-9 px-3"
                onClick={() => window.open(problem.link, "_blank")}
              >
                <ExternalLink className="h-4 w-4" />
                <span className="ml-2">Solve</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Sheet open={notesOpen} onOpenChange={setNotesOpen}>
        <SheetContent
          side="right"
          className="flex h-full w-full max-w-2xl flex-col p-0 sm:max-w-xl"
          onPointerDownOutside={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <SheetHeader className="border-b px-6 py-4 pr-12">
            <SheetTitle className="truncate">{problem.title}</SheetTitle>
            <SheetDescription>
              Keep notes handy without losing your place in the problem list.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-hidden px-6 py-4">
            <Tabs defaultValue="notes" className="flex h-full flex-col">
              <TabsList className="h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
                <TabsTrigger
                  value="notes"
                  className="flex-none rounded-xl border border-border bg-muted px-4 py-2"
                >
                  Notes
                </TabsTrigger>
                <TabsTrigger
                  value="bookmarks"
                  className="flex-none rounded-xl border border-border bg-muted px-4 py-2"
                >
                  Bookmarks ({bookmarkedProblems.length})
                </TabsTrigger>
                <TabsTrigger
                  value="all-notes"
                  className="flex-none rounded-xl border border-border bg-muted px-4 py-2"
                >
                  All Notes ({notedProblems.length})
                </TabsTrigger>
              </TabsList>

              <div className="mt-4 flex-1 overflow-y-auto pr-1">
                <TabsContent value="notes" className="mt-0">
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Add your notes, approach, or key insights for this problem.
                    </p>
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Write your notes here... e.g. Use two pointers, Time: O(n), Space: O(1)"
                      className="min-h-[280px] w-full resize-none rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <Button
                      onClick={handleSaveNote}
                      disabled={isSavingNote}
                      className="w-full"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {isSavingNote ? "Saving..." : "Save Note"}
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="bookmarks" className="mt-0">
                  {bookmarkedProblems.length === 0 ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                      No bookmarks yet. Star problems to bookmark them.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {bookmarkedProblems.map(({ problem: p, progress: prog }) => (
                        <div
                          key={prog._id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{p!.title}</p>
                            <p className="text-xs text-muted-foreground">{p!.topic}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                                difficultyClasses[p!.difficulty],
                              )}
                            >
                              {p!.difficulty}
                            </span>
                            <button
                              onClick={() => window.open(p!.link, "_blank")}
                              className="text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="all-notes" className="mt-0">
                  {notedProblems.length === 0 ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">
                      No notes yet. Add notes to problems to see them here.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notedProblems.map(({ problem: p, progress: prog }) => (
                        <div
                          key={prog._id}
                          className="space-y-2 rounded-xl border border-border bg-muted/30 px-4 py-3"
                        >
                          <div className="flex items-center justify-between">
                            <p className="truncate text-sm font-medium">{p!.title}</p>
                            <button
                              onClick={() => window.open(p!.link, "_blank")}
                              className="ml-2 shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                            {prog.notes}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
