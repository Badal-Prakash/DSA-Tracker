"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Target } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { buildPracticeFocus } from "@/lib/progress-insights";
import { getProgressQueryKey } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { Problem, Progress } from "@/types";

const diffBadge: Record<string, string> = {
  Easy: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  Medium: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  Hard: "text-rose-400 bg-rose-400/10 border-rose-400/20",
};

export function PracticeFocus() {
  const { data: user, isLoading: authLoading } = useAuthUser();
  const { data: progressData = [], isLoading: progressLoading } = useQuery<Progress[]>({
    queryKey: getProgressQueryKey(user?.id),
    queryFn: () => fetchJson<Progress[]>("/api/progress", "Failed to fetch progress"),
    enabled: Boolean(user?.id),
  });
  const { data: allProblems = [], isLoading: problemsLoading } = useQuery<Problem[]>({
    queryKey: ["problems-all"],
    queryFn: () => fetchJson<Problem[]>("/api/problems", "Failed to fetch problems"),
  });

  if (authLoading || progressLoading || problemsLoading) {
    return (
      <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
        <Skeleton className="h-4 w-28 bg-white/10 mb-4" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded bg-white/10 mb-2" />)}
      </div>
    );
  }

  const focusItems = buildPracticeFocus(allProblems, progressData, 5);

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Practice Focus</h3>
        </div>
        <Link href="/revision" className="text-[11px] text-primary hover:underline flex items-center gap-0.5">
          Revision <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      {focusItems.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">
          Solve a few problems and your personalized focus list appears here.
        </p>
      ) : (
        <div className="space-y-1.5">
          {focusItems.map((item) => (
            <div
              key={item.problem._id}
              className="problem-row group flex items-center gap-2 px-2 py-2 rounded-md border border-white/[0.04] hover:border-white/10 hover:bg-navy-900/50 transition-all"
            >
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground/90 truncate">{item.problem.title}</p>
                <p className="text-[10px] text-muted-foreground truncate">{item.reason}</p>
              </div>
              <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium shrink-0", diffBadge[item.problem.difficulty] ?? "text-muted-foreground border-white/10")}>
                {item.problem.difficulty}
              </span>
              <a
                href={item.problem.link}
                target="_blank"
                rel="noopener noreferrer"
                className="h-6 px-2 text-[10px] rounded border border-white/10 text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors shrink-0 flex items-center"
              >
                Solve
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
