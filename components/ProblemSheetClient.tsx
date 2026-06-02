"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ProblemList } from "@/components/problem-list";
import { fetchJson } from "@/lib/client-fetch";
import { useAuthUser } from "@/hooks/use-auth-user";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";
import { SheetType } from "@/lib/sheets";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryError } from "@/components/query-error";
import { usePrefetchProblemSheets } from "@/hooks/use-prefetch-problem-sheets";
import { getProblemSheetQueryOptions } from "@/lib/problem-queries";

interface ProblemSheetClientProps {
  sheet: SheetType;
}

export function ProblemSheetClient({ sheet }: ProblemSheetClientProps) {
  const queryClient = useQueryClient();
  const { filters, setFilters } = useUrlFilters();
  const { data: user } = useAuthUser();
  const progressQueryKey = getProgressQueryKey(user?.id);
  usePrefetchProblemSheets(sheet);

  const {
    data: problems = [],
    isLoading: problemsLoading,
    isError: problemsError,
  } = useQuery<Problem[]>({
    ...getProblemSheetQueryOptions(sheet),
  });

  const { data: progressData = [] } = useQuery<Progress[]>({
    queryKey: progressQueryKey,
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });

  const progressMap = useMemo(() => {
    const map: Record<string, Progress> = {};
    progressData.forEach((p) => {
      map[p.problemId] = p;
    });
    return map;
  }, [progressData]);

  const toggleMutation = useMutation({
    mutationFn: async ({
      id,
      solved,
      bookmarked,
    }: {
      id: string;
      solved?: boolean;
      bookmarked?: boolean;
    }) =>
      fetchJson(`/api/progress/${id}`, "Failed to update progress", {
        method: "PATCH",
        body: JSON.stringify({ solved, bookmarked }),
      }),
    // Optimistic update: patch progressData in-place without triggering a refetch
    // This prevents the list from reshuffling while the mutation is in flight
    onMutate: async ({ id, solved, bookmarked }) => {
      await queryClient.cancelQueries({ queryKey: progressQueryKey });

      const previous = queryClient.getQueryData<Progress[]>(progressQueryKey);

      queryClient.setQueryData<Progress[]>(progressQueryKey, (old = []) => {
        const existing = old.find((p) => p.problemId === id);
        if (existing) {
          return old.map((p) =>
            p.problemId === id
              ? {
                  ...p,
                  ...(solved !== undefined ? { solved } : {}),
                  ...(bookmarked !== undefined ? { bookmarked } : {}),
                  updatedAt: new Date().toISOString(),
                  ...(solved ? { solvedAt: new Date().toISOString() } : {}),
                }
              : p
          );
        }
        // New entry
        return [
          ...old,
          {
            _id: `optimistic-${id}`,
            problemId: id,
            solved: solved ?? false,
            bookmarked: bookmarked ?? false,
            notes: "",
            updatedAt: new Date().toISOString(),
            ...(solved ? { solvedAt: new Date().toISOString() } : {}),
          },
        ];
      });

      return { previous };
    },
    onError: (_err, _vars, context) => {
      // Roll back on error
      if (context?.previous) {
        queryClient.setQueryData(progressQueryKey, context.previous);
      }
    },
    onSettled: () => {
      // Invalidate by prefix so it works even if user?.id wasn't set yet when the key was captured
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const onToggleSolved = (problemId: string, current: boolean) => {
    toggleMutation.mutate({ id: problemId, solved: !current });
  };

  const onToggleBookmark = (problemId: string, current: boolean) => {
    toggleMutation.mutate({ id: problemId, bookmarked: !current });
  };

  if (problemsLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-xl bg-navy-800 border border-white/[0.06]" />
        ))}
      </div>
    );
  }

  if (problemsError) {
    return <QueryError message="Failed to load problems." />;
  }

  return (
    <ProblemList
      problems={problems}
      progressMap={progressMap}
      onToggleSolved={onToggleSolved}
      onToggleBookmark={onToggleBookmark}
      searchQuery={filters.search}
      difficultyFilter={filters.difficulty || "All"}
      statusFilter={filters.status}
      topicFilter={filters.topic}
      companyFilter={filters.company}
      sortBy={filters.sortBy}
      sheet={sheet}
      clearFilters={() =>
        setFilters({
          status: "unsolved",
          difficulty: "",
          topic: "",
          company: "",
          search: "",
          sortBy: "sheet_order",
        })
      }
    />
  );
}
