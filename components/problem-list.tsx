"use client";

import { useQuery } from "@tanstack/react-query";
import { ProblemCard } from "@/components/problem-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/store";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";

interface ProblemListProps {
  sheet: SheetType;
}

export function ProblemList({ sheet }: ProblemListProps) {
  const { filters } = useAppStore();

  const { data: problems, isLoading: problemsLoading } = useQuery({
    queryKey: ["problems", sheet, filters],
    queryFn: async () => {
      const params = new URLSearchParams({
        sheet: SHEET_SLUG_MAP[sheet],
        ...(filters.difficulty && { difficulty: filters.difficulty }),
        ...(filters.topic && { topic: filters.topic }),
        // Bug 2 fix: pass search to API
        ...(filters.search && { search: filters.search }),
      });

      const response = await fetch(`/api/problems?${params}`);
      if (!response.ok) throw new Error("Failed to fetch problems");
      return response.json();
    },
  });

  const { data: progressData = [] } = useQuery({
    queryKey: ["progress"],
    queryFn: async () => {
      try {
        const response = await fetch("/api/progress");
        if (!response.ok) throw new Error("Failed to fetch progress");
        return response.json();
      } catch (error) {
        console.error("Error fetching progress:", error);
        return [];
      }
    },
  });

  if (problemsLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!problems || problems.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No problems found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {problems.map((problem: any) => {
        // Bug 6 fix: compare as strings since problemId is ObjectId in DB
        const problemProgress = progressData.find(
          (p: any) => p.problemId?.toString() === problem._id?.toString()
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
