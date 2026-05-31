"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ProblemList } from "@/components/problem-list";
import { fetchJson } from "@/lib/client-fetch";
import { useAuthUser } from "@/hooks/use-auth-user";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryError } from "@/components/query-error";

interface ProblemSheetClientProps {
  sheet: SheetType;
}

export function ProblemSheetClient({ sheet }: ProblemSheetClientProps) {
  const queryClient = useQueryClient();
  const { filters, setFilters } = useUrlFilters();
  const { data: user } = useAuthUser();
  const isAdmin = user?.role === "admin";
  const progressQueryKey = getProgressQueryKey(user?.id);
  const problemsQueryKey = ["problems", sheet] as const;

  const {
    data: problems = [],
    isLoading: problemsLoading,
    isError: problemsError,
  } = useQuery<Problem[]>({
    queryKey: problemsQueryKey,
    queryFn: () =>
      fetchJson<Problem[]>(
        `/api/problems?${new URLSearchParams({ sheet: SHEET_SLUG_MAP[sheet] })}`,
        "Failed to fetch problems"
      ),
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

  // ── Toggle solved/bookmark ─────────────────────────────────────────────────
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
      if (context?.previous) {
        queryClient.setQueryData(progressQueryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  // ── Edit problem (admin) ───────────────────────────────────────────────────
  const editMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Problem> }) =>
      fetchJson<Problem>(`/api/problems/${id}`, "Failed to update problem", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData<Problem[]>(problemsQueryKey, (old = []) =>
        old.map((p) => (p._id === updated._id ? { ...p, ...updated } : p))
      );
    },
  });

  // ── Delete problem (admin) ─────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      fetchJson(`/api/problems/${id}`, "Failed to delete problem", { method: "DELETE" }),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<Problem[]>(problemsQueryKey, (old = []) =>
        old.filter((p) => p._id !== id)
      );
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const onToggleSolved = (problemId: string, current: boolean) => {
    toggleMutation.mutate({ id: problemId, solved: !current });
  };

  const onToggleBookmark = (problemId: string, current: boolean) => {
    toggleMutation.mutate({ id: problemId, bookmarked: !current });
  };

  const onEditProblem = async (problem: Problem, updates: Partial<Problem>) => {
    await editMutation.mutateAsync({ id: problem._id, updates });
  };

  const onDeleteProblem = async (problemId: string) => {
    await deleteMutation.mutateAsync(problemId);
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
      isAdmin={isAdmin}
      onEditProblem={onEditProblem}
      onDeleteProblem={onDeleteProblem}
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
