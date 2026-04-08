"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Circle,
  CircleCheckBig,
  Clock3,
  ExternalLink,
  NotebookPen,
  Save,
  Star,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AUTH_USER_QUERY_KEY, useAuthUser } from "@/hooks/use-auth-user";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, difficultyClasses, statusClasses, statusLabel } from "@/lib/utils";
import { fetchJson } from "@/lib/client-fetch";
import {
  deriveProgressStatus,
  getNextProgressState,
} from "@/lib/progress-insights";
import { getProgressQueryKey, getStatsQueryKey } from "@/lib/query-keys";
import { Problem, Progress, ProgressStatus } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface ProblemCardProps {
  problem: Problem;
  progress?: Progress | null;
}

type ProgressUpdate = {
  status?: ProgressStatus;
  solved?: boolean;
  bookmarked?: boolean;
  notes?: string;
};

const progressStatuses: ProgressStatus[] = [
  "not_started",
  "attempted",
  "solved",
];

type IconActionButtonProps = {
  active?: boolean;
  icon: ReactNode;
  label: string;
  tooltipLabel?: string;
  onClick: () => void;
  tone?: "default" | "info" | "success" | "warning";
};

const toneClasses = {
  default:
    "text-muted-foreground hover:border-border/80 hover:bg-muted/70 hover:text-foreground",
  info: "text-muted-foreground hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400",
  success:
    "text-muted-foreground hover:border-green-500/30 hover:bg-green-500/10 hover:text-green-600 dark:hover:text-green-400",
  warning:
    "text-muted-foreground hover:border-yellow-500/30 hover:bg-yellow-500/10 hover:text-yellow-600 dark:hover:text-yellow-400",
} as const;

const activeToneClasses = {
  default: "border-border bg-muted/80 text-foreground",
  info: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  success:
    "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400",
  warning:
    "border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
} as const;

function IconActionButton({
  active = false,
  icon,
  label,
  tooltipLabel,
  onClick,
  tone = "default",
}: IconActionButtonProps) {
  return (
    <div className="group/icon relative flex">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClick}
        aria-label={label}
        title={tooltipLabel ?? label}
        className={cn(
          "h-9 w-9 rounded-full border border-transparent bg-transparent transition-all duration-200",
          active ? activeToneClasses[tone] : toneClasses[tone],
        )}
      >
        {icon}
      </Button>
      <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 rounded-md border border-border/70 bg-popover px-2 py-1 text-[11px] font-medium text-popover-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover/icon:opacity-100 group-focus-within/icon:opacity-100">
        {tooltipLabel ?? label}
      </span>
    </div>
  );
}

export function ProblemCard({ problem, progress }: ProblemCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user } = useAuthUser();
  const progressQueryKey = getProgressQueryKey(user?.id);
  const statsQueryKey = getStatsQueryKey(user?.id);

  const [status, setStatus] = useState<ProgressStatus>(deriveProgressStatus(progress));
  const [isBookmarked, setIsBookmarked] = useState(progress?.bookmarked || false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteText, setNoteText] = useState(progress?.notes || "");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const uniqueCompanies = Array.from(
    new Set(problem.companies.map((company) => company.trim()).filter(Boolean)),
  );
  const metaDetails = [problem.topic, uniqueCompanies.join(", ")].filter(Boolean);
  const metaLabel = metaDetails.join(" • ") || "General prep";

  useEffect(() => {
    setStatus(deriveProgressStatus(progress));
    setIsBookmarked(progress?.bookmarked || false);
    setNoteText(progress?.notes || "");
  }, [progress]);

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
    .filter((item) => item.bookmarked)
    .map((item) => ({
      progress: item,
      problem: allProblems.find(
        (candidate) => candidate._id?.toString() === item.problemId?.toString(),
      ),
    }))
    .filter((item) => item.problem);

  const notedProblems = allProgress
    .filter((item) => item.notes.trim().length > 0)
    .map((item) => ({
      progress: item,
      problem: allProblems.find(
        (candidate) => candidate._id?.toString() === item.problemId?.toString(),
      ),
    }))
    .filter((item) => item.problem);

  const updateProgress = useMutation({
    mutationFn: async (updates: ProgressUpdate) =>
      fetchJson<Progress>(
        `/api/progress/${problem._id}`,
        "Failed to update progress",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        },
      ),
    onMutate: async (updates: ProgressUpdate) => {
      await queryClient.cancelQueries({ queryKey: progressQueryKey });

      const previousProgress =
        queryClient.getQueryData<Progress[]>(progressQueryKey) ?? [];
      const existingProgress = previousProgress.find(
        (item) => item.problemId?.toString() === problem._id?.toString(),
      );
      const nextProgressState = getNextProgressState(existingProgress, updates);

      const optimisticProgress: Progress = existingProgress
        ? {
            ...existingProgress,
            ...nextProgressState,
            updatedAt: new Date().toISOString(),
          }
        : {
            _id: problem._id,
            problemId: problem._id,
            status: nextProgressState.status,
            solved: nextProgressState.solved,
            bookmarked: nextProgressState.bookmarked,
            notes: nextProgressState.notes,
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
    onError: (error, _updates, context) => {
      if (context?.previousProgress) {
        queryClient.setQueryData(progressQueryKey, context.previousProgress);
      }

      const description =
        error instanceof Error ? error.message : "Failed to update progress";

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

  const handleStatusChange = (nextStatus: ProgressStatus) => {
    setStatus(nextStatus);
    updateProgress.mutate({ status: nextStatus });
  };

  const handleBookmark = () => {
    const nextBookmarked = !isBookmarked;

    setIsBookmarked(nextBookmarked);
    updateProgress.mutate({ bookmarked: nextBookmarked });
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
      <div className="group rounded-xl border border-border/70 bg-card/90 px-4 py-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="min-w-0 truncate text-base font-semibold leading-tight sm:text-lg">
                {problem.title}
              </h3>
              <span
                className={cn(
                  "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                  difficultyClasses[problem.difficulty],
                )}
              >
                {problem.difficulty}
              </span>
            </div>
            <p className="mt-1 truncate text-sm text-muted-foreground">{metaLabel}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 lg:ml-6">
            <div className="flex items-center gap-1 rounded-full border border-border/70 bg-muted/20 p-1">
              <IconActionButton
                active={status === "not_started"}
                label={status === "not_started" ? "Marked as not started" : "Mark as not started"}
                tooltipLabel="Not Started"
                onClick={() => handleStatusChange("not_started")}
                icon={<Circle className="h-4 w-4" />}
              />
              <IconActionButton
                active={status === "attempted"}
                label={status === "attempted" ? "Marked as attempted" : "Mark as attempted"}
                tooltipLabel="Attempted"
                onClick={() => handleStatusChange("attempted")}
                tone="info"
                icon={<Clock3 className="h-4 w-4" />}
              />
              <IconActionButton
                active={status === "solved"}
                label={status === "solved" ? "Marked as solved" : "Mark as solved"}
                tooltipLabel="Solved"
                onClick={() => handleStatusChange("solved")}
                tone="success"
                icon={<CircleCheckBig className="h-4 w-4" />}
              />
            </div>

            <div className="flex items-center gap-1 rounded-full border border-border/70 bg-muted/20 p-1">
              <IconActionButton
                active={isBookmarked}
                label={isBookmarked ? "Remove bookmark" : "Bookmark problem"}
                tooltipLabel="Bookmark"
                onClick={handleBookmark}
                tone="warning"
                icon={<Star className={cn("h-4 w-4", isBookmarked && "fill-current")} />}
              />
              <IconActionButton
                active={Boolean(noteText.trim())}
                label="Open notes"
                tooltipLabel="Notes"
                onClick={() => setNotesOpen(true)}
                tone="info"
                icon={<NotebookPen className="h-4 w-4" />}
              />
            </div>

            <div className="group/icon relative flex">
              <Button
                type="button"
                size="icon"
                onClick={() => window.open(problem.link, "_blank")}
                aria-label={`Solve ${problem.title}`}
                title="Solve"
                className="h-9 w-9 rounded-full shadow-sm"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
              <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 rounded-md border border-border/70 bg-popover px-2 py-1 text-[11px] font-medium text-popover-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover/icon:opacity-100 group-focus-within/icon:opacity-100">
                Solve
              </span>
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
                    <div className="flex flex-wrap items-center gap-2">
                      {progressStatuses.map((option) => (
                        <Button
                          key={option}
                          type="button"
                          size="sm"
                          variant={status === option ? "secondary" : "outline"}
                          className={cn(
                            "h-8 rounded-full px-3 text-xs",
                            status === option && statusClasses[option],
                          )}
                          onClick={() => handleStatusChange(option)}
                        >
                          {statusLabel[option]}
                        </Button>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Add your notes, approach, or key insights for this problem.
                    </p>
                    <textarea
                      value={noteText}
                      onChange={(event) => setNoteText(event.target.value)}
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
                      {bookmarkedProblems.map(({ problem: bookmarkedProblem, progress: bookmarkedProgress }) => (
                        <div
                          key={bookmarkedProgress._id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {bookmarkedProblem!.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {bookmarkedProblem!.topic}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                                difficultyClasses[bookmarkedProblem!.difficulty],
                              )}
                            >
                              {bookmarkedProblem!.difficulty}
                            </span>
                            <button
                              onClick={() => window.open(bookmarkedProblem!.link, "_blank")}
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
                      {notedProblems.map(({ problem: notedProblem, progress: notedProgress }) => (
                        <div
                          key={notedProgress._id}
                          className="space-y-2 rounded-xl border border-border bg-muted/30 px-4 py-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {notedProblem!.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {statusLabel[deriveProgressStatus(notedProgress)]}
                              </p>
                            </div>
                            <button
                              onClick={() => window.open(notedProblem!.link, "_blank")}
                              className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                            {notedProgress.notes}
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
