"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";

export function TopicMastery() {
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
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Topic Mastery</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-12 rounded-xl" />
          ))}
        </CardContent>
      </Card>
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
        message={error instanceof Error ? error.message : "Failed to load topic mastery."}
      />
    );
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Topic Mastery</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {stats?.topicBreakdown.map((topic) => (
          <div
            key={topic.topic}
            className="rounded-2xl border border-border bg-muted/20 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{topic.topic}</p>
                <p className="text-xs text-muted-foreground">
                  {topic.solved}/{topic.total} solved • {topic.attempted} attempted
                </p>
              </div>
              <span className="text-sm font-semibold">
                {Math.round(topic.completionPercentage)}%
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
