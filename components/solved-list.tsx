"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { CircleCheckBig } from "lucide-react";
import { ProblemCard } from "@/components/problem-card";
import { QueryError } from "@/components/query-error";
import { ShowMoreButton } from "@/components/show-more-button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";

const INITIAL_VISIBLE_ITEMS = 6;

export function SolvedList() {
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
              : "Failed to load solved problems."
        }
      />
    );
  }

  const solvedProblems = progressData
    .filter((progress) => progress.solved)
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    .map((progress) => ({
      progress,
      problem: allProblems.find(
        (problem) => problem._id?.toString() === progress.problemId?.toString(),
      ),
    }))
    .filter((item) => item.problem);
  const visibleSolvedProblems = expanded
    ? solvedProblems
    : solvedProblems.slice(0, INITIAL_VISIBLE_ITEMS);
  const hiddenCount = Math.max(0, solvedProblems.length - visibleSolvedProblems.length);

  if (solvedProblems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <div className="rounded-full bg-muted p-6">
          <CircleCheckBig className="h-10 w-10 text-muted-foreground" />
        </div>
        <div>
          <p className="text-lg font-semibold">No solved questions yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Mark problems as solved from any sheet and they&apos;ll show up here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {solvedProblems.length} problem{solvedProblems.length !== 1 ? "s" : ""} solved
      </p>
      {visibleSolvedProblems.map(({ problem, progress }) => (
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
