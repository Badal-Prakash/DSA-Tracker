"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { ProblemCard } from "@/components/problem-card";
import { ShowMoreButton } from "@/components/show-more-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { buildRevisionBuckets } from "@/lib/progress-insights";
import { getProgressQueryKey } from "@/lib/query-keys";
import { Problem, Progress } from "@/types";

const INITIAL_VISIBLE_ITEMS = 4;
const FOCUS_SECTION_KEY = "__focus__";

export function RevisionBoard() {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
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
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-48 rounded-2xl" />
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

  if (progressError || problemsError) {
    return (
      <QueryError
        message={
          progressErrorMessage instanceof Error
            ? progressErrorMessage.message
            : problemsErrorMessage instanceof Error
              ? problemsErrorMessage.message
              : "Failed to load your revision workspace."
        }
      />
    );
  }

  const buckets = buildRevisionBuckets(allProblems, progressData);
  const summaryCards = [
    { label: "Retry Soon", value: buckets.retrySoon.length },
    { label: "Review Solved", value: buckets.reviewSolved.length },
    { label: "Saved for Later", value: buckets.savedForLater.length },
    { label: "Notes to Revisit", value: buckets.notesToRevisit.length },
  ];

  const sections = [
    {
      title: "Retry Soon",
      description: "Problems you already touched and should revisit before they go stale.",
      items: buckets.retrySoon,
    },
    {
      title: "Review Solved",
      description: "Solved problems that are ready for a spaced-repetition pass.",
      items: buckets.reviewSolved,
    },
    {
      title: "Saved for Later",
      description: "Bookmarked problems you flagged before you started them.",
      items: buckets.savedForLater,
    },
    {
      title: "Notes to Revisit",
      description: "Problems with notes that still deserve another look.",
      items: buckets.notesToRevisit,
    },
  ].filter((section) => section.items.length > 0);
  const visibleFocusItems = expandedSections[FOCUS_SECTION_KEY]
    ? buckets.focus
    : buckets.focus.slice(0, INITIAL_VISIBLE_ITEMS);
  const hiddenFocusCount = Math.max(0, buckets.focus.length - visibleFocusItems.length);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <Card key={card.label} className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{card.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {buckets.focus.length > 0 && (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Recommended Next</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {visibleFocusItems.map((item) => (
              <div
                key={item.problem._id}
                className="rounded-2xl border border-border bg-muted/20 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{item.problem.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.reason}</p>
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
            <ShowMoreButton
              expanded={Boolean(expandedSections[FOCUS_SECTION_KEY])}
              hiddenCount={hiddenFocusCount}
              onToggle={() =>
                setExpandedSections((current) => ({
                  ...current,
                  [FOCUS_SECTION_KEY]: !current[FOCUS_SECTION_KEY],
                }))
              }
            />
          </CardContent>
        </Card>
      )}

      {sections.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No revision items yet. Start attempting, bookmarking, or solving problems and this board will organize the next steps for you.
          </CardContent>
        </Card>
      ) : (
        sections.map((section) => (
          <section key={section.title} className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold">{section.title}</h2>
              <p className="text-sm text-muted-foreground">{section.description}</p>
            </div>
            <div className="space-y-4">
              {(expandedSections[section.title]
                ? section.items
                : section.items.slice(0, INITIAL_VISIBLE_ITEMS)
              ).map((item) => (
                <ProblemCard
                  key={`${section.title}-${item.problem._id}`}
                  problem={item.problem}
                  progress={item.progress}
                />
              ))}
              <ShowMoreButton
                expanded={Boolean(expandedSections[section.title])}
                hiddenCount={Math.max(
                  0,
                  section.items.length -
                    (expandedSections[section.title]
                      ? section.items.length
                      : Math.min(section.items.length, INITIAL_VISIBLE_ITEMS)),
                )}
                onToggle={() =>
                  setExpandedSections((current) => ({
                    ...current,
                    [section.title]: !current[section.title],
                  }))
                }
              />
            </div>
          </section>
        ))
      )}
    </div>
  );
}
