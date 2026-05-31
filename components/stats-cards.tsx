"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Target, Flame, Bookmark, TrendingUp, RotateCcw } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { cn } from "@/lib/utils";

export function StatsCards() {
  const { data: user, isLoading: authLoading, isError: authError, error: authErr } = useAuthUser();
  const {
    data: stats,
    isLoading,
    isError,
    error,
  } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  if (authLoading || isLoading) {
    return (
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[88px] rounded-xl bg-navy-800 border border-white/[0.06]" />
        ))}
      </div>
    );
  }

  if (authError)
    return <QueryError message={authErr instanceof Error ? authErr.message : "Session error."} />;
  if (!user) return null;
  if (isError)
    return <QueryError message={error instanceof Error ? error.message : "Failed to load stats."} />;

  const totalSolved = stats?.totalSolved ?? 0;
  const totalProblems = stats?.totalProblems ?? 0;
  const progressPct = stats?.progressPercentage ?? 0;
  const dueReviews = stats?.dueReviews ?? 0;
  const bookmarked = stats?.bookmarked ?? 0;
  const easyCount = stats?.easyCount ?? 0;
  const mediumCount = stats?.mediumCount ?? 0;
  const hardCount = stats?.hardCount ?? 0;

  const cards = [
    {
      title: "Total Solved",
      value: totalSolved,
      sub: `of ${totalProblems} problems`,
      icon: CheckCircle2,
      accent: "text-emerald-400",
      iconBg: "bg-emerald-500/10 border-emerald-500/20",
    },
    {
      title: "Easy Solved",
      value: easyCount,
      sub: "problems done",
      icon: Target,
      accent: "text-emerald-300",
      iconBg: "bg-emerald-500/8 border-emerald-500/15",
    },
    {
      title: "Medium Solved",
      value: mediumCount,
      sub: "problems done",
      icon: TrendingUp,
      accent: "text-amber-400",
      iconBg: "bg-amber-500/10 border-amber-500/20",
    },
    {
      title: "Hard Solved",
      value: hardCount,
      sub: "problems done",
      icon: Flame,
      accent: "text-rose-400",
      iconBg: "bg-rose-500/10 border-rose-500/20",
    },
    {
      title: "Revision Due",
      value: dueReviews,
      sub: "due today",
      icon: RotateCcw,
      accent: "text-amber-400",
      iconBg: "bg-amber-500/10 border-amber-500/20",
    },
    {
      title: "Bookmarks",
      value: bookmarked,
      sub: "total saved",
      icon: Bookmark,
      accent: "text-blue-400",
      iconBg: "bg-blue-500/10 border-blue-500/20",
    },
  ];

  return (
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <div
          key={card.title}
          className="group relative overflow-hidden rounded-xl border border-white/[0.06] bg-[#141923] p-3.5 hover:border-white/10 transition-all hover:bg-[#1a2030]"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="text-[11px] font-medium text-white/40 leading-tight">{card.title}</span>
            <div className={cn("p-1.5 rounded-lg border", card.iconBg)}>
              <card.icon className={cn("h-3 w-3", card.accent)} />
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className={cn("text-2xl font-bold tracking-tight font-mono leading-none", card.accent)}>
              {card.value}
            </span>
            <span className="text-[10px] text-white/25 mt-1">{card.sub}</span>
          </div>

          {/* Completion bar only on first card */}
          {card.title === "Total Solved" && (
            <div className="mt-2.5 h-0.5 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                style={{ width: `${Math.round(progressPct)}%` }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
