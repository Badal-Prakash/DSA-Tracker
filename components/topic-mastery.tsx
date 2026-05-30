"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { cn } from "@/lib/utils";

const topicColors = [
  "bg-blue-500",
  "bg-violet-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-orange-500",
];

export function TopicMastery() {
  const { data: user, isLoading: authLoading, isError: authError, error: authErrorMessage } = useAuthUser();
  const { data: stats, isLoading, isError, error } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  if (authLoading || isLoading) {
    return (
      <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
        <Skeleton className="h-4 w-28 bg-white/10 mb-4" />
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full rounded bg-white/10 mb-2" />)}
      </div>
    );
  }

  if (authError) return <QueryError message={authErrorMessage instanceof Error ? authErrorMessage.message : "Session error."} />;
  if (!user) return null;
  if (isError) return <QueryError message={error instanceof Error ? error.message : "Failed to load topic mastery."} />;

  const topics = stats?.topicBreakdown ?? [];

  // Sort by solved count descending, take top 5
  const topTopics = [...topics]
    .sort((a, b) => b.solved - a.solved)
    .slice(0, 5);

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Topics Progress</h3>
        <span className="text-[10px] text-muted-foreground">Top 5 Topics</span>
      </div>

      {topTopics.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">
          Solve problems to see topic breakdown here.
        </p>
      ) : (
        <div className="space-y-3">
          {topTopics.map((topic, i) => {
            const pct = Math.round(topic.completionPercentage);
            return (
              <div key={topic.topic} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/80 truncate max-w-[140px]">{topic.topic}</span>
                  <span className="text-[10px] font-mono text-muted-foreground ml-2 shrink-0">{topic.solved}/{topic.total}</span>
                </div>
                <div className="h-1.5 rounded-full bg-navy-900">
                  <div
                    className={cn("h-1.5 rounded-full transition-all duration-700", topicColors[i % topicColors.length])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
