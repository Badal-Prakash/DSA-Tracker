"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Star, NotebookPen, X, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn, difficultyClasses } from "@/lib/utils";
import { Problem, Progress } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface ProblemCardProps {
  problem: Problem;
  progress?: Progress | null;
}

export function ProblemCard({ problem, progress }: ProblemCardProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
    queryKey: ["progress"],
    queryFn: async () => {
      const res = await fetch("/api/progress");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: notesOpen,
  });

  const { data: allProblems = [] } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: async () => {
      const res = await fetch("/api/problems");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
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
    mutationFn: async (updates: { solved?: boolean; bookmarked?: boolean; notes?: string }) => {
      const response = await fetch(`/api/progress/${problem._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update progress");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["problems"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["progress"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update progress", variant: "destructive" });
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

      {/* Notes / Bookmarks Panel */}
      {notesOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setNotesOpen(false)}
          />

          {/* Slide-in panel */}
          <div className="relative ml-auto h-full w-full max-w-md bg-background shadow-2xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="font-semibold text-lg truncate pr-4">{problem.title}</h2>
              <button
                onClick={() => setNotesOpen(false)}
                className="rounded-sm opacity-70 hover:opacity-100 transition-opacity"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <Tabs defaultValue="notes">
                <TabsList>
                  <TabsTrigger value="notes">
                    📝 Notes
                  </TabsTrigger>
                  <TabsTrigger value="bookmarks">
                    ⭐ Bookmarks ({bookmarkedProblems.length})
                  </TabsTrigger>
                  <TabsTrigger value="all-notes">
                    🗒️ All Notes ({notedProblems.length})
                  </TabsTrigger>
                </TabsList>

                {/* Notes Tab */}
                <TabsContent value="notes">
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Add your notes, approach, or key insights for this problem.
                    </p>
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Write your notes here... e.g. Use two pointers, Time: O(n), Space: O(1)"
                      className="w-full min-h-[240px] rounded-xl border border-input bg-muted/30 px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    />
                    <Button
                      onClick={handleSaveNote}
                      disabled={isSavingNote}
                      className="w-full"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {isSavingNote ? "Saving..." : "Save Note"}
                    </Button>
                  </div>
                </TabsContent>

                {/* Bookmarks Tab */}
                <TabsContent value="bookmarks">
                  {bookmarkedProblems.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-sm">
                      No bookmarks yet. Star problems to bookmark them.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {bookmarkedProblems.map(({ problem: p, progress: prog }) => (
                        <div
                          key={prog._id}
                          className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3 gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{p!.title}</p>
                            <p className="text-xs text-muted-foreground">{p!.topic}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                              difficultyClasses[p!.difficulty]
                            )}>
                              {p!.difficulty}
                            </span>
                            <button
                              onClick={() => window.open(p!.link, "_blank")}
                              className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* All Notes Tab */}
                <TabsContent value="all-notes">
                  {notedProblems.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-sm">
                      No notes yet. Add notes to problems to see them here.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {notedProblems.map(({ problem: p, progress: prog }) => (
                        <div
                          key={prog._id}
                          className="rounded-xl border border-border bg-muted/30 px-4 py-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium truncate">{p!.title}</p>
                            <button
                              onClick={() => window.open(p!.link, "_blank")}
                              className="text-muted-foreground hover:text-foreground transition-colors shrink-0 ml-2"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-muted-foreground whitespace-pre-wrap">{prog.notes}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      )}
    </>
  );
}