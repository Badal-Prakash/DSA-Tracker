"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProblemCard } from "@/components/problem-card";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/use-auth-user";
import { fetchJson } from "@/lib/client-fetch";
import { getProgressQueryKey } from "@/lib/query-keys";
import { useAppStore } from "@/store";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { Problem, Progress } from "@/types";

interface ProblemListProps {
  sheet: SheetType;
}

const PROBLEMS_PER_PAGE = 10;

function getPaginationItems(currentPage: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const startPage = Math.max(2, currentPage - 1);
  const endPage = Math.min(totalPages - 1, currentPage + 1);
  const items: Array<number | "left-ellipsis" | "right-ellipsis"> = [1];

  if (startPage > 2) {
    items.push("left-ellipsis");
  }

  for (let page = startPage; page <= endPage; page += 1) {
    items.push(page);
  }

  if (endPage < totalPages - 1) {
    items.push("right-ellipsis");
  }

  items.push(totalPages);

  return items;
}

export function ProblemList({ sheet }: ProblemListProps) {
  const { filters } = useAppStore();
  const [currentPage, setCurrentPage] = useState(1);
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();

  const {
    data: problems = [],
    isLoading: problemsLoading,
    isError: problemsError,
    error: problemsErrorMessage,
  } = useQuery<Problem[]>({
    queryKey: ["problems", sheet],
    queryFn: () =>
      fetchJson<Problem[]>(
        `/api/problems?${new URLSearchParams({ sheet: SHEET_SLUG_MAP[sheet] })}`,
        "Failed to fetch problems",
      ),
  });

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

  useEffect(() => {
    setCurrentPage(1);
  }, [sheet, filters.difficulty, filters.topic, filters.company, filters.search]);

  const normalizedSearch = filters.search.trim().toLowerCase();
  const solvedProblemIds = new Set(
    progressData
      .filter((progress) => progress.solved)
      .map((progress) => progress.problemId?.toString()),
  );

  const matchingProblems = problems.filter((problem) => {
    if (filters.difficulty && problem.difficulty !== filters.difficulty) {
      return false;
    }

    if (filters.topic && problem.topic !== filters.topic) {
      return false;
    }

    if (
      filters.company &&
      !problem.companies.some(
        (company) => company.toLowerCase() === filters.company.toLowerCase(),
      )
    ) {
      return false;
    }

    if (normalizedSearch && !problem.title.toLowerCase().includes(normalizedSearch)) {
      return false;
    }

    return true;
  });
  const visibleProblems = matchingProblems.filter(
    (problem) => !solvedProblemIds.has(problem._id?.toString()),
  );
  const totalPages = Math.max(
    1,
    Math.ceil(visibleProblems.length / PROBLEMS_PER_PAGE),
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * PROBLEMS_PER_PAGE;
  const paginatedProblems = visibleProblems.slice(
    startIndex,
    startIndex + PROBLEMS_PER_PAGE,
  );
  const endIndex = startIndex + paginatedProblems.length;

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  if (authLoading || problemsLoading || progressLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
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

  if (problemsError) {
    return (
      <QueryError
        message={
          problemsErrorMessage instanceof Error
            ? problemsErrorMessage.message
            : "Failed to load problems."
        }
      />
    );
  }

  if (progressError) {
    return (
      <QueryError
        message={
          progressErrorMessage instanceof Error
            ? progressErrorMessage.message
            : "Failed to load your progress."
        }
      />
    );
  }

  if (problems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No problems found.</p>
      </div>
    );
  }

  if (matchingProblems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No problems found.</p>
      </div>
    );
  }

  if (visibleProblems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          All matching problems are solved. Check the Solved tab to review them.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {totalPages > 1 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {startIndex + 1}-{endIndex} of {visibleProblems.length} unsolved problems
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={safeCurrentPage === 1}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>

            {getPaginationItems(safeCurrentPage, totalPages).map((item) => {
              if (typeof item !== "number") {
                return (
                  <span
                    key={item}
                    className="px-2 text-sm text-muted-foreground"
                  >
                    ...
                  </span>
                );
              }

              return (
                <Button
                  key={item}
                  variant={item === safeCurrentPage ? "default" : "outline"}
                  size="sm"
                  className="min-w-9"
                  onClick={() => setCurrentPage(item)}
                >
                  {item}
                </Button>
              );
            })}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={safeCurrentPage === totalPages}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {paginatedProblems.map((problem) => {
        const problemProgress = progressData.find(
          (p) => p.problemId?.toString() === problem._id?.toString(),
        );

        return (
          <ProblemCard
            key={problem._id}
            problem={problem}
            progress={problemProgress}
          />
        );
      })}
    </div>
  );
}
