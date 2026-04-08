"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";

export function ProgressChart() {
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
          <CardTitle>Progress Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded-full bg-muted" />
            <div className="grid grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="space-y-2 text-center">
                  <div className="mx-auto h-8 w-10 animate-pulse rounded bg-muted" />
                  <div className="mx-auto h-3 w-14 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          </div>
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
        message={error instanceof Error ? error.message : "Failed to load progress overview."}
      />
    );
  }

  const progress = stats?.progressPercentage || 0;
  const goalProgress = stats?.goal.completionPercentage || 0;
  const recentActivity = stats?.activity.slice(-7) || [];
  const activityMax = Math.max(
    1,
    ...recentActivity.map((day) => day.solved + day.attempted),
  );

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Progress Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Completion</span>
            <span className="text-sm text-muted-foreground">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-secondary rounded-full h-3">
            <div
              className="bg-primary h-3 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Daily Goal</span>
              <span className="text-sm text-muted-foreground">
                {stats?.goal.solvedToday || 0}/{stats?.goal.dailySolvedTarget || 0}
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full rounded-full bg-secondary">
              <div
                className="h-2.5 rounded-full bg-green-500 transition-all duration-500"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {stats?.goal.remaining
                ? `${stats.goal.remaining} more solve${stats.goal.remaining !== 1 ? "s" : ""} to hit today’s target`
                : "Daily goal complete. Nice work."}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-green-600">{stats?.totalSolved || 0}</div>
              <div className="text-xs text-muted-foreground">Solved</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">{stats?.attempted || 0}</div>
              <div className="text-xs text-muted-foreground">Attempted</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-600">{stats?.dueReviews || 0}</div>
              <div className="text-xs text-muted-foreground">Due Review</div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-muted/20 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium">Last 7 days</span>
              <span className="text-xs text-muted-foreground">
                solves and attempts
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {recentActivity.map((day) => {
                const total = day.solved + day.attempted;
                const height = Math.max(12, (total / activityMax) * 72);

                return (
                  <div key={day.date} className="space-y-2 text-center">
                    <div className="flex h-20 items-end justify-center rounded-xl bg-muted/40 px-1 py-2">
                      <div
                        className="w-full rounded-md bg-primary/80"
                        style={{ height }}
                      />
                    </div>
                    <div>
                      <p className="text-xs font-medium">{total}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(day.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
