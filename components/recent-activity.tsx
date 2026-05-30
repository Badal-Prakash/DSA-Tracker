"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";
import { CheckCircle2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export function RecentActivity() {
  const { data: user, isLoading: authLoading, isError: authError, error: authErrorMessage } = useAuthUser();
  const { data: progressData, isLoading } = useQuery<Progress[]>({
    queryKey: getProgressQueryKey(user?.id),
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });

  const { data: problems } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
  });

  if (authLoading || isLoading) {
    return (
      <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
        <Skeleton className="h-4 w-28 bg-white/10 mb-4" />
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded bg-white/10 mb-1.5" />)}
      </div>
    );
  }

  if (authError) return <QueryError message={authErrorMessage instanceof Error ? authErrorMessage.message : "Session error."} />;
  if (!user) return null;

  const recentlySolved = (progressData ?? [])
    .filter((p) => p.solved)
    .sort((a, b) => {
      const dateA = new Date(a.solvedAt ?? a.updatedAt).getTime();
      const dateB = new Date(b.solvedAt ?? b.updatedAt).getTime();
      return dateB - dateA;
    })
    .slice(0, 8)
    .map((p) => {
      const problem = (problems ?? []).find((pr) => pr._id === p.problemId);
      return { progress: p, problem };
    })
    .filter((item) => item.problem);

  const difficultyStyle: Record<string, string> = {
    Easy: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    Medium: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    Hard: "text-rose-400 bg-rose-400/10 border-rose-400/20",
  };

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
        <span className="text-[10px] text-muted-foreground">Last 8 solved</span>
      </div>

      {recentlySolved.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          No solved problems yet. Start grinding! 💪
        </div>
      ) : (
        <div className="space-y-0">
          {recentlySolved.map(({ progress, problem }) => {
            const diff = problem!.difficulty as string;
            const solvedDate = new Date(progress.solvedAt ?? progress.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });

            return (
              <div
                key={progress.problemId}
                className="problem-row flex items-center gap-3 px-2 py-2.5 rounded-md border-b border-white/[0.03] last:border-0"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="flex-1 text-xs font-medium text-foreground/85 truncate">
                  {problem!.name ?? problem!.title}
                </span>
                <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium shrink-0", difficultyStyle[diff] ?? "text-muted-foreground")}>
                  {diff}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0 flex items-center gap-1">
                  <Clock className="h-2.5 w-2.5" />
                  {solvedDate}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
