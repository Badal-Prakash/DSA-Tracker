"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { cn } from "@/lib/utils";

const sheetColors = [
  { gradient: "from-blue-500 to-blue-600", track: "bg-blue-500/20", bar: "bg-blue-500" },
  { gradient: "from-violet-500 to-violet-600", track: "bg-violet-500/20", bar: "bg-violet-500" },
  { gradient: "from-emerald-500 to-emerald-600", track: "bg-emerald-500/20", bar: "bg-emerald-500" },
  { gradient: "from-orange-500 to-orange-600", track: "bg-orange-500/20", bar: "bg-orange-500" },
];

export function SheetProgress() {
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
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-md bg-white/10 mb-2" />)}
      </div>
    );
  }

  if (authError) return <QueryError message={authErrorMessage instanceof Error ? authErrorMessage.message : "Session error."} />;
  if (!user) return null;
  if (isError) return <QueryError message={error instanceof Error ? error.message : "Failed to load sheet progress."} />;

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">Sheet Completion</h3>
      </div>

      {/* Donut-style summary */}
      <div className="flex items-center gap-4 mb-4 p-3 rounded-md bg-navy-900/60 border border-white/[0.05]">
        <div className="relative h-16 w-16 shrink-0">
          <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15.9" fill="none"
              stroke="hsl(var(--primary))" strokeWidth="3"
              strokeDasharray={`${Math.round(stats?.progressPercentage ?? 0)} 100`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold text-foreground">{Math.round(stats?.progressPercentage ?? 0)}%</span>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">Overall</p>
          <p className="text-lg font-bold text-foreground font-mono">{stats?.totalSolved || 0}</p>
          <p className="text-[10px] text-muted-foreground">problems solved</p>
        </div>
      </div>

      <div className="space-y-3">
        {(stats?.sheetBreakdown ?? []).map((sheet, i) => {
          const col = sheetColors[i % sheetColors.length];
          const pct = Math.round(sheet.completionPercentage);
          return (
            <div key={sheet.sheet} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn("h-2 w-2 rounded-full bg-gradient-to-r", col.gradient)} />
                  <span className="text-[11px] font-medium text-foreground/80">{sheet.label}</span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">{pct}%</span>
              </div>
              <div className={cn("h-1.5 rounded-full", col.track)}>
                <div
                  className={cn("h-1.5 rounded-full transition-all duration-700", col.bar)}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
