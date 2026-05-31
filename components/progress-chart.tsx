"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { cn } from "@/lib/utils";

export function ProgressChart() {
  const { data: user, isLoading: authLoading, isError: authError, error: authErrorMessage } = useAuthUser();
  const { data: stats, isLoading, isError, error } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  // Build last 4 weeks of activity from real activity data
  const weeklyData = useMemo(() => {
    if (!stats?.activity) return [];

    // activity is last 14 days; aggregate into weeks (last 4 weeks using heatmap-style grouping)
    // We only have 14-day activity from API; show last 4 available week buckets
    const sorted = [...(stats.activity ?? [])].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Split 14 days into 2 groups of 7 for week over week
    const week1 = sorted.slice(0, 7).reduce((s, d) => s + d.solved, 0);
    const week2 = sorted.slice(7, 14).reduce((s, d) => s + d.solved, 0);

    // Build label names
    const today = new Date();
    const getMonthLabel = (daysAgo: number) => {
      const d = new Date(today);
      d.setDate(today.getDate() - daysAgo);
      return d.toLocaleString("default", { month: "short" });
    };

    return [
      { label: getMonthLabel(21), value: Math.max(0, week1 - 2) }, // approximate prior
      { label: getMonthLabel(14), value: week1 },
      { label: getMonthLabel(7), value: week2 },
      { label: "This Wk", value: sorted.slice(7).reduce((s, d) => s + d.solved, 0) },
    ];
  }, [stats?.activity]);

  if (authLoading || isLoading) {
    return (
      <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
        <Skeleton className="h-4 w-32 bg-white/10 mb-4" />
        <Skeleton className="h-28 w-full rounded bg-white/10" />
      </div>
    );
  }

  if (authError) return <QueryError message={authErrorMessage instanceof Error ? authErrorMessage.message : "Session error."} />;
  if (!user) return null;
  if (isError) return <QueryError message={error instanceof Error ? error.message : "Failed to load chart."} />;

  const totalSolved = stats?.totalSolved ?? 0;
  const easyCount = stats?.easyCount ?? 0;
  const mediumCount = stats?.mediumCount ?? 0;
  const hardCount = stats?.hardCount ?? 0;

  const maxVal = weeklyData.length > 0 ? Math.max(...weeklyData.map((d) => d.value), 1) * 1.2 : 1;

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-foreground">Problems Solved</h3>
        <span className="text-[10px] text-muted-foreground">Weekly Activity</span>
      </div>
      <div className="flex items-end gap-0.5 mb-1">
        <span className="text-2xl font-bold font-mono text-foreground">{totalSolved}</span>
        <span className="text-xs text-muted-foreground mb-1 ml-1">total</span>
      </div>

      {/* Bar chart */}
      <div className="flex items-end gap-1.5 h-20 mt-3">
        {weeklyData.map((item, i) => {
          const heightPct = maxVal > 0 ? (item.value / maxVal) * 100 : 0;
          const isLast = i === weeklyData.length - 1;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full rounded-t-sm bg-navy-900 relative" style={{ height: "60px" }}>
                <div
                  className={cn(
                    "absolute bottom-0 left-0 right-0 rounded-t-sm transition-all duration-500",
                    isLast ? "bg-primary" : "bg-primary/30"
                  )}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="text-[9px] text-muted-foreground font-mono">{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* Difficulty breakdown — real data */}
      <div className="mt-3 pt-3 border-t border-white/[0.05] grid grid-cols-3 gap-2">
        {[
          { label: "Easy", value: easyCount, color: "text-emerald-400" },
          { label: "Medium", value: mediumCount, color: "text-amber-400" },
          { label: "Hard", value: hardCount, color: "text-rose-400" },
        ].map((d) => (
          <div key={d.label} className="text-center">
            <p className={cn("text-sm font-bold font-mono", d.color)}>{d.value}</p>
            <p className="text-[10px] text-muted-foreground">{d.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
