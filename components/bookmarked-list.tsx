"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { ProblemCard } from "@/components/problem-card";
import { QueryError } from "@/components/query-error";
import { ShowMoreButton } from "@/components/show-more-button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Bookmark } from "lucide-react";
import { Problem, Progress } from "@/types";

const INITIAL_VISIBLE_ITEMS = 6;

export function BookmarkedList() {
  const [expanded, setExpanded] = useState(false);
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();
  const {
    data: progressData = [],
    isLoading: progressLoading,
    isError: progressError,
    error: progressErrorMessage,
  } = useQuery<Progress[]>({
    queryKey: getProgressQueryKey(user?.id),
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });

  const {
    data: allProblems = [],
    isLoading: problemsLoading,
    isError: problemsError,
    error: problemsErrorMessage,
  } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
  });

  const isLoading = authLoading || progressLoading || problemsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (authError) {
    return (
      <QueryError
        message={
          authErrorMessage instanceof Error
            ? authErrorMessage.message
            : "Failed to verify your session."
        }
      />
    );
  }

  if (!user) {
    return null;
  }

  if (progressError || problemsError) {
    return (
      <QueryError
        message={
          progressErrorMessage instanceof Error
            ? progressErrorMessage.message
            : problemsErrorMessage instanceof Error
              ? problemsErrorMessage.message
              : "Failed to load bookmarks."
        }
      />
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
  const visibleBookmarked = expanded
    ? bookmarked
    : bookmarked.slice(0, INITIAL_VISIBLE_ITEMS);
  const hiddenCount = Math.max(0, bookmarked.length - visibleBookmarked.length);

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
      {visibleBookmarked.map(({ problem, progress }) => (
        <ProblemCard
          key={progress._id}
          problem={problem!}
          progress={progress}
        />
      ))}
      <ShowMoreButton
        expanded={expanded}
        hiddenCount={hiddenCount}
        onToggle={() => setExpanded((current) => !current)}
      />
    </div>
  );
}
