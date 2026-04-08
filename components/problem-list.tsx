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
import { matchesTopic } from "@/lib/problem-filters";
import {
  deriveProgressStatus,
  getProgressMap,
  isReviewDue,
} from "@/lib/progress-insights";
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
  }, [
    sheet,
    filters.status,
    filters.difficulty,
    filters.topic,
    filters.company,
    filters.search,
    filters.sortBy,
  ]);

  const normalizedSearch = filters.search.trim().toLowerCase();
  const progressMap = getProgressMap(progressData);

  const matchesBaseFilters = (problem: Problem) => {
    if (filters.difficulty && problem.difficulty !== filters.difficulty) {
      return false;
    }

    if (filters.topic && !matchesTopic(problem.topic, filters.topic)) {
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
  };

  const matchesStatusFilter = (problem: Problem) => {
    const progress = progressMap.get(problem._id?.toString());
    const status = deriveProgressStatus(progress);

    switch (filters.status) {
      case "unsolved":
        return status !== "solved";
      case "not_started":
      case "attempted":
      case "solved":
        return status === filters.status;
      case "bookmarked":
        return Boolean(progress?.bookmarked);
      case "noted":
        return Boolean(progress?.notes.trim());
      case "review":
        return isReviewDue(progress);
      default:
        return true;
    }
  };

  const sortProblems = (firstProblem: Problem, secondProblem: Problem) => {
    if (filters.sortBy === "updated_desc") {
      const firstUpdatedAt = progressMap.get(firstProblem._id?.toString())?.updatedAt;
      const secondUpdatedAt = progressMap.get(secondProblem._id?.toString())?.updatedAt;

      if (firstUpdatedAt && secondUpdatedAt) {
        return (
          new Date(secondUpdatedAt).getTime() - new Date(firstUpdatedAt).getTime()
        );
      }

      if (firstUpdatedAt) {
        return -1;
      }

      if (secondUpdatedAt) {
        return 1;
      }
    }

    if (filters.sortBy === "difficulty") {
      const difficultyRank = {
        Easy: 0,
        Medium: 1,
        Hard: 2,
      } as const;

      const difficultyDelta =
        difficultyRank[firstProblem.difficulty] - difficultyRank[secondProblem.difficulty];

      if (difficultyDelta !== 0) {
        return difficultyDelta;
      }
    }

    if (filters.sortBy === "title") {
      return firstProblem.title.localeCompare(secondProblem.title);
    }

    return firstProblem.order - secondProblem.order;
  };

  const baseMatchingProblems = problems.filter(matchesBaseFilters);
  const matchingProblems = baseMatchingProblems
    .filter(matchesStatusFilter)
    .sort(sortProblems);
  const totalPages = Math.max(
    1,
    Math.ceil(matchingProblems.length / PROBLEMS_PER_PAGE),
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * PROBLEMS_PER_PAGE;
  const paginatedProblems = matchingProblems.slice(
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

  if (baseMatchingProblems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No problems found.</p>
      </div>
    );
  }

  if (matchingProblems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          {filters.status === "unsolved"
            ? "All matching problems are solved. Use the status filter to review them."
            : "No problems match your current filters."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {totalPages > 1 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {startIndex + 1}-{endIndex} of {matchingProblems.length} problems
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
