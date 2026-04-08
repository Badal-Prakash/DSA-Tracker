"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Target, Flame, Bookmark } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";

export function StatsCards() {
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();
  const { data: stats, isLoading, isError, error } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  if (authLoading || isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (authError) {
    return (
      <QueryError
        message={
          authErrorMessage instanceof Error
            ? authErrorMessage.message
            : "Failed to verify your session."
        }
      />
    );
  }

  if (!user) {
    return null;
  }

  if (isError) {
    return (
      <QueryError
        message={error instanceof Error ? error.message : "Failed to load stats."}
      />
    );
  }

  const cards = [
    {
      title: "Solved",
      value: stats?.totalSolved || 0,
      icon: CheckCircle,
      color: "text-green-600 dark:text-green-400",
      helper: `${Math.round(stats?.progressPercentage || 0)}% overall`,
    },
    {
      title: "Attempted",
      value: stats?.attempted || 0,
      icon: Target,
      color: "text-blue-600 dark:text-blue-400",
      helper: `${stats?.notesCount || 0} with notes`,
    },
    {
      title: "Review Due",
      value: stats?.dueReviews || 0,
      icon: Flame,
      color: "text-orange-600 dark:text-orange-400",
      helper: `${stats?.bookmarked || 0} bookmarked`,
    },
    {
      title: "Streak",
      value: stats?.streak || 0,
      icon: Bookmark,
      color: "text-purple-600 dark:text-purple-400",
      helper: `${stats?.solvedToday || 0} solved today`,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title} className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className={`h-4 w-4 ${card.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="mt-1 text-xs text-muted-foreground">{card.helper}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
