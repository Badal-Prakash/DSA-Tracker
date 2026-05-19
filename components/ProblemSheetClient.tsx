"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ProblemList } from "@/components/problem-list";
import { useAppStore } from "@/store";
import { fetchJson } from "@/lib/client-fetch";
import { Problem, Progress } from "@/types";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";

interface ProblemSheetClientProps {
  sheet: SheetType;
}

export function ProblemSheetClient({ sheet }: ProblemSheetClientProps) {
  const queryClient = useQueryClient();
  const { filters } = useAppStore();

  const { data: problems = [] } = useQuery<Problem[]>({
    queryKey: ["problems", sheet],
    queryFn: () =>
      fetchJson<Problem[]>(
        `/api/problems?${new URLSearchParams({ sheet: SHEET_SLUG_MAP[sheet] })}`,
        "Failed to fetch problems",
      ),
  });

  const { data: progressData = [] } = useQuery<Progress[]>({
    queryKey: ["progress"],
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
  });

  const progressMap = useMemo(() => {
    const map: Record<string, { problemId: string; solved: boolean; bookmarked: boolean; notes?: string }> = {};
    progressData.forEach((p) => {
      map[p.problemId] = {
        problemId: p.problemId,
        solved: p.solved,
        bookmarked: p.bookmarked,
        notes: p.notes,
      };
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
      queryClient.invalidateQueries({ queryKey: ["progress"] });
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
      sheet={sheet}
    />
  );
}
