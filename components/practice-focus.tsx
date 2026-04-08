"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { fetchJson } from "@/lib/client-fetch";
import { buildPracticeFocus } from "@/lib/progress-insights";
import { getSheetLabel } from "@/lib/sheets";
import { getProgressQueryKey } from "@/lib/query-keys";
import { cn, difficultyClasses, statusClasses, statusLabel } from "@/lib/utils";
import { Problem, Progress } from "@/types";

export function PracticeFocus() {
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();
  const {
    data: progressData = [],
    isLoading: progressLoading,
    isError: progressError,
    error: progressErrorMessage,
  } = useQuery<Progress[]>({
    queryKey: getProgressQueryKey(user?.id),
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });
  const {
    data: allProblems = [],
    isLoading: problemsLoading,
    isError: problemsError,
    error: problemsErrorMessage,
  } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
  });

  if (authLoading || progressLoading || problemsLoading) {
    return (
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Practice Focus</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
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
              : "Failed to load your practice focus."
        }
      />
    );
  }

  const focusItems = buildPracticeFocus(allProblems, progressData, 5);

  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Practice Focus</CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href="/revision">
            Revision
            <ArrowUpRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {focusItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Start practicing a few problems and your personalized next steps will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {focusItems.map((item) => (
              <div
                key={item.problem._id}
                className="rounded-2xl border border-border bg-muted/20 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.problem.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.reason}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                          difficultyClasses[item.problem.difficulty],
                        )}
                      >
                        {item.problem.difficulty}
                      </span>
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                          statusClasses[item.status],
                        )}
                      >
                        {statusLabel[item.status]}
                      </span>
                      <span className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                        {item.problem.topic}
                      </span>
                      <span className="inline-flex rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                        {getSheetLabel(item.problem.sheet)}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(item.problem.link, "_blank")}
                  >
                    Solve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
