"use client";

import { useQuery } from "@tanstack/react-query";
import { ProblemCard } from "@/components/problem-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Bookmark } from "lucide-react";
import { Problem, Progress } from "@/types";

export function BookmarkedList() {
  const { data: progressData = [], isLoading: progressLoading } = useQuery<Progress[]>({
    queryKey: ["progress"],
    queryFn: async () => {
      const res = await fetch("/api/progress");
      if (!res.ok) throw new Error("Failed to fetch progress");
      return res.json();
    },
  });

  const { data: allProblems = [], isLoading: problemsLoading } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: async () => {
      const res = await fetch("/api/problems");
      if (!res.ok) throw new Error("Failed to fetch problems");
      return res.json();
    },
  });

  const isLoading = progressLoading || problemsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  const bookmarked = progressData
    .filter((p) => p.bookmarked)
    .map((prog) => ({
      progress: prog,
      problem: allProblems.find(
        (prob) => prob._id?.toString() === prog.problemId?.toString()
      ),
    }))
    .filter((x) => x.problem);

  if (bookmarked.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <div className="rounded-full bg-muted p-6">
          <Bookmark className="h-10 w-10 text-muted-foreground" />
        </div>
        <div>
          <p className="font-semibold text-lg">No bookmarks yet</p>
          <p className="text-muted-foreground text-sm mt-1">
            Star problems on any sheet to save them here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{bookmarked.length} problem{bookmarked.length !== 1 ? "s" : ""} bookmarked</p>
      {bookmarked.map(({ problem, progress }) => (
        <ProblemCard
          key={progress._id}
          problem={problem!}
          progress={progress}
        />
      ))}
    </div>
  );
}