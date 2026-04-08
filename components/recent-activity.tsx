"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { deriveProgressStatus } from "@/lib/progress-insights";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";

// Bug 4 fix: fetch real data from progress API
export function RecentActivity() {
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();
  const {
    data: progressData,
    isLoading,
    isError: progressError,
    error: progressErrorMessage,
  } = useQuery<Progress[]>({
    queryKey: getProgressQueryKey(user?.id),
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });

  const {
    data: problems,
    isError: problemsError,
    error: problemsErrorMessage,
  } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
  });

  if (authLoading || isLoading) {
    return (
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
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

  if (progressError || problemsError) {
    return (
      <QueryError
        message={
          progressErrorMessage instanceof Error
            ? progressErrorMessage.message
            : problemsErrorMessage instanceof Error
              ? problemsErrorMessage.message
              : "Failed to load recent activity."
        }
      />
    );
  }

  // Get recently updated progress entries, sorted by updatedAt
  const recentActivity = (progressData as Progress[] | undefined)
    ?.filter(
      (p) =>
        deriveProgressStatus(p) !== "not_started" ||
        p.bookmarked ||
        p.notes.trim().length > 0,
    )
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5)
    .map((p) => {
      const problem = problems?.find(
        (prob) => prob._id?.toString() === p.problemId?.toString()
      );
      const timeAgo = getTimeAgo(new Date(p.updatedAt));
      const status = deriveProgressStatus(p);
      const action =
        status === "solved"
          ? "Solved"
          : p.notes.trim()
            ? "Noted"
            : p.bookmarked
              ? "Bookmarked"
              : "Attempted";
      return { id: p._id, action, problem: problem?.title || "Unknown", time: timeAgo };
    }) ?? [];

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No activity yet. Start solving problems!
          </p>
        ) : (
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between">
                <div className="space-y-1 min-w-0 flex-1 mr-4">
                  <p className="text-sm font-medium truncate">{activity.problem}</p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
                <Badge
                  variant={activity.action === "Solved" ? "default" : "secondary"}
                >
                  {activity.action}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days !== 1 ? "s" : ""} ago`;
}
