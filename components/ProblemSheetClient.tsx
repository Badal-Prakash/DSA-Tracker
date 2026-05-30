"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ProblemList } from "@/components/problem-list";
import { fetchJson } from "@/lib/client-fetch";
import { useAuthUser } from "@/hooks/use-auth-user";
import { getProgressQueryKey, getStatsQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { useUrlFilters } from "@/hooks/use-url-filters";

interface ProblemSheetClientProps {
  sheet: SheetType;
}

export function ProblemSheetClient({ sheet }: ProblemSheetClientProps) {
  const queryClient = useQueryClient();
  const { filters, setFilters } = useUrlFilters();
  const { data: user } = useAuthUser();
  const progressQueryKey = getProgressQueryKey(user?.id);
  const statsQueryKey = getStatsQueryKey(user?.id);

  const { data: problems = [] } = useQuery<Problem[]>({
    queryKey: ["problems", sheet],
    queryFn: () =>
      fetchJson<Problem[]>(
        `/api/problems?${new URLSearchParams({ sheet: SHEET_SLUG_MAP[sheet] })}`,
        "Failed to fetch problems",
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

  const toggleMutation = useMutation({
    mutationFn: async ({ id, solved, bookmarked }: { id: string; solved?: boolean; bookmarked?: boolean }) => {
      return fetchJson(
        `/api/progress/${id}`,
        "Failed to update progress",
        {
          method: "PATCH",
          body: JSON.stringify({ solved, bookmarked }),
        }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: progressQueryKey });
      queryClient.invalidateQueries({ queryKey: statsQueryKey });
    },
  });

  const onToggleSolved = (problemId: string, current: boolean) => {
    toggleMutation.mutateAsync({ id: problemId, solved: !current });
  };

  const onToggleBookmark = (problemId: string, current: boolean) => {
    toggleMutation.mutateAsync({ id: problemId, bookmarked: !current });
  };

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
      clearFilters={() => setFilters({
        status: "unsolved",
        difficulty: "",
        topic: "",
        company: "",
        search: "",
        sortBy: "sheet_order",
      })}
    />
  );
}
