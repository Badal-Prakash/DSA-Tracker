"use client";

import { useMemo, useRef } from "react";
import { Problem, Progress } from "@/types";
import { deriveProgressStatus, isReviewDue } from "@/lib/progress-insights";
import { matchesTopic, getTopicOptions } from "@/lib/problem-filters";
import { CategorySection } from "./CategorySection";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

type SheetType = "a2z" | "sde" | "core" | "babbar";

interface ProblemListProps {
  problems: Problem[];
  progressMap: Record<string, Progress>;
  onToggleSolved: (problemId: string, current: boolean) => void;
  onToggleBookmark: (problemId: string, current: boolean) => void;
  searchQuery?: string;
  difficultyFilter?: string;
  statusFilter?: string;
  topicFilter?: string;
  companyFilter?: string;
  sortBy?: string;
  sheet?: SheetType;
  clearFilters?: () => void;
  isAdmin?: boolean;
  onEditProblem?: (
    problem: Problem,
    updates: Partial<Problem>,
  ) => Promise<void>;
  onDeleteProblem?: (problemId: string) => Promise<void>;
}

const DIFFICULTY_ORDER: Record<string, number> = {
  Easy: 0,
  Medium: 1,
  Hard: 2,
};

function matchesCompany(companies: string[] | undefined, selected: string) {
  if (!selected) return true;
  const n = selected.trim().toLowerCase();
  return Boolean(companies?.some((c) => c.trim().toLowerCase() === n));
}

function sortProblems(
  problems: Problem[],
  progressMap: Record<string, Progress>,
  sortBy: string,
) {
  return [...problems].sort((a, b) => {
    if (sortBy === "updated_desc") {
      const aT = progressMap[a._id]?.updatedAt
        ? new Date(progressMap[a._id].updatedAt).getTime()
        : 0;
      const bT = progressMap[b._id]?.updatedAt
        ? new Date(progressMap[b._id].updatedAt).getTime()
        : 0;
      return bT - aT || a.order - b.order;
    }
    if (sortBy === "difficulty") {
      return (
        (DIFFICULTY_ORDER[a.difficulty] ?? 1) -
          (DIFFICULTY_ORDER[b.difficulty] ?? 1) || a.order - b.order
      );
    }
    if (sortBy === "title") return a.title.localeCompare(b.title);
    return a.order - b.order;
  });
}

// Filter problems without progressMap — used to compute stable order
function filterWithoutProgress(
  problems: Problem[],
  searchQuery: string,
  difficultyFilter: string,
  topicFilter: string,
  companyFilter: string,
) {
  return problems.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (
      q &&
      !p.title.toLowerCase().includes(q) &&
      !p.topic.toLowerCase().includes(q) &&
      !p.companies?.some((c) => c.toLowerCase().includes(q))
    )
      return false;
    if (difficultyFilter !== "All" && p.difficulty !== difficultyFilter)
      return false;
    if (topicFilter && !matchesTopic(p.topic, topicFilter)) return false;
    if (!matchesCompany(p.companies, companyFilter)) return false;
    return true;
  });
}

export function ProblemList({
  problems,
  progressMap,
  onToggleSolved,
  onToggleBookmark,
  searchQuery = "",
  difficultyFilter = "All",
  statusFilter = "unsolved",
  topicFilter = "",
  companyFilter = "",
  sortBy = "sheet_order",
  clearFilters,
  isAdmin,
  onEditProblem,
  onDeleteProblem,
}: ProblemListProps) {
  // STEP 1: Compute stable sorted+filtered list WITHOUT progressMap.
  // This never reshuffles when you mark a problem solved.
  const stableFiltered = useMemo(() => {
    const base = filterWithoutProgress(
      problems,
      searchQuery,
      difficultyFilter,
      topicFilter,
      companyFilter,
    );
    // For sort modes that don't depend on progress, sort here stably
    if (sortBy !== "updated_desc") {
      return sortProblems(base, {}, sortBy);
    }
    return base;
  }, [
    problems,
    searchQuery,
    difficultyFilter,
    topicFilter,
    companyFilter,
    sortBy,
  ]);

  // STEP 2: For updated_desc, we need progressMap once to seed initial order,
  // but we freeze it so it doesn't reshuffle on every optimistic update.
  // We use a ref-based snapshot: capture progressMap only when stableFiltered changes.
  const sortSnapshotRef = useRef<Record<string, Progress>>({});
  const prevStableRef = useRef<Problem[]>([]);
  if (prevStableRef.current !== stableFiltered) {
    prevStableRef.current = stableFiltered;
    sortSnapshotRef.current = progressMap; // snapshot at the time filters change
  }

  const stableSorted = useMemo(() => {
    if (sortBy === "updated_desc") {
      return sortProblems(stableFiltered, sortSnapshotRef.current, sortBy);
    }
    return stableFiltered;
  }, [stableFiltered, sortBy]);

  // STEP 3: Apply progress-dependent filters (solved/unsolved/bookmarked etc.)
  // This may change visibility but never changes ORDER of visible items.
  const filtered = useMemo(() => {
    if (!statusFilter || statusFilter === "all") return stableSorted;
    return stableSorted.filter((p) => {
      const prog = progressMap[p._id];
      const ps = deriveProgressStatus(prog);
      if (statusFilter === "solved" && ps !== "solved") return false;
      if (statusFilter === "not_started" && ps !== "not_started") return false;
      if (statusFilter === "attempted" && ps !== "attempted") return false;
      if (statusFilter === "bookmarked" && !prog?.bookmarked) return false;
      if (statusFilter === "noted" && !prog?.notes?.trim()) return false;
      if (statusFilter === "review" && !isReviewDue(prog)) return false;
      if (statusFilter === "unsolved" && ps === "solved") return false;
      return true;
    });
  }, [stableSorted, statusFilter, progressMap]);

  // STEP 4: Group by topic — order is driven by stable sorted list, not progressMap
  const topicGroups = useMemo(() => {
    const order: string[] = [];
    const map: Record<string, Problem[]> = {};
    filtered.forEach((p) => {
      if (!map[p.topic]) {
        order.push(p.topic);
        map[p.topic] = [];
      }
      map[p.topic].push(p);
    });
    return order.map((topic) => ({ topic, problems: map[topic] }));
  }, [filtered]);

  const totalSolved = problems.filter((p) => progressMap[p._id]?.solved).length;
  const allTopics = useMemo(() => getTopicOptions(problems), [problems]);

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.06] mb-5">
          <Search className="h-10 w-10 text-white/20" />
        </div>
        <h3 className="text-base font-semibold text-white/70 mb-1">
          No problems found
        </h3>
        <p className="text-sm text-white/30 max-w-xs mb-6">
          Try adjusting your filters or search terms.
        </p>
        <Button
          onClick={() => clearFilters?.()}
          variant="outline"
          className="rounded-lg border-white/10 bg-white/5 hover:bg-white/10 text-white text-xs h-8"
        >
          Reset filters
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Overall progress bar */}
      <div className="flex items-center gap-3 px-1 mb-3">
        <div className="flex-1 h-1 rounded-full bg-white/[0.05] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-emerald-400 transition-all duration-700"
            style={{
              width: `${problems.length > 0 ? (totalSolved / problems.length) * 100 : 0}%`,
            }}
          />
        </div>
        <span className="text-[11px] font-mono text-white/25 flex-shrink-0">
          {totalSolved} / {problems.length}
        </span>
      </div>

      {/* Topic sections */}
      {topicGroups.map(({ topic, problems: topicProblems }, idx) => (
        <CategorySection
          key={topic}
          stepNumber={idx + 1}
          topic={topic}
          problems={topicProblems}
          progressMap={progressMap}
          onToggleSolved={onToggleSolved}
          onToggleBookmark={onToggleBookmark}
          defaultOpen={idx < 2}
          isAdmin={isAdmin}
          onEditProblem={onEditProblem}
          onDeleteProblem={onDeleteProblem}
          allTopics={allTopics}
        />
      ))}
    </div>
  );
}
