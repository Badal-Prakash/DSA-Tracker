"use client";

import { useMemo } from "react";
import { CategorySection } from "./CategorySection";
import { deriveProgressStatus, isReviewDue } from "@/lib/progress-insights";
import { matchesTopic } from "@/lib/problem-filters";
import { Problem, Progress } from "@/types";

type SheetType = "a2z" | "sde" | "core";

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
}

// Ordered topic list matching Striver's A2Z sheet progression
const TOPIC_ORDER = [
  "Array",
  "Matrix",
  "String",
  "Two Pointers",
  "Linked List",
  "Stack",
  "Queue",
  "Tree",
  "BST",
  "Graph",
  "Heap",
  "Trie",
  "DP",
  "Greedy",
  "Backtracking",
  "Bit Manipulation",
  "Math",
  "Design",
];

const DIFFICULTY_ORDER: Record<Problem["difficulty"], number> = {
  Easy: 0,
  Medium: 1,
  Hard: 2,
};

function matchesCompany(problemCompanies: string[] | undefined, selectedCompany: string) {
  if (!selectedCompany) {
    return true;
  }

  const normalizedSelectedCompany = selectedCompany.trim().toLowerCase();

  return Boolean(
    problemCompanies?.some(
      (company) => company.trim().toLowerCase() === normalizedSelectedCompany,
    ),
  );
}

function sortProblems(
  problems: Problem[],
  progressMap: Record<string, Progress>,
  sortBy: string,
) {
  const sortedProblems = [...problems];

  sortedProblems.sort((firstProblem, secondProblem) => {
    if (sortBy === "updated_desc") {
      const firstUpdated = progressMap[firstProblem._id]?.updatedAt
        ? new Date(progressMap[firstProblem._id].updatedAt).getTime()
        : 0;
      const secondUpdated = progressMap[secondProblem._id]?.updatedAt
        ? new Date(progressMap[secondProblem._id].updatedAt).getTime()
        : 0;

      return secondUpdated - firstUpdated || firstProblem.order - secondProblem.order;
    }

    if (sortBy === "difficulty") {
      return (
        DIFFICULTY_ORDER[firstProblem.difficulty] -
          DIFFICULTY_ORDER[secondProblem.difficulty] ||
        firstProblem.order - secondProblem.order
      );
    }

    if (sortBy === "title") {
      return (
        firstProblem.title.localeCompare(secondProblem.title) ||
        firstProblem.order - secondProblem.order
      );
    }

    return firstProblem.order - secondProblem.order;
  });

  return sortedProblems;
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
}: ProblemListProps) {
  const grouped = useMemo(() => {
    const filtered = problems.filter((p) => {
      const prog = progressMap[p._id];
      const progressStatus = deriveProgressStatus(prog);
      const normalizedSearchQuery = searchQuery.trim().toLowerCase();
      const matchSearch =
        !normalizedSearchQuery ||
        p.title.toLowerCase().includes(normalizedSearchQuery) ||
        p.topic.toLowerCase().includes(normalizedSearchQuery) ||
        p.companies?.some((company) =>
          company.toLowerCase().includes(normalizedSearchQuery)
        );
      const matchDifficulty =
        difficultyFilter === "All" || p.difficulty === difficultyFilter;
      const matchTopic = !topicFilter || matchesTopic(p.topic, topicFilter);
      const matchCompany = matchesCompany(p.companies, companyFilter);

      let matchStatus = true;
      if (statusFilter === "solved") matchStatus = progressStatus === "solved";
      else if (statusFilter === "not_started") matchStatus = progressStatus === "not_started";
      else if (statusFilter === "attempted") matchStatus = progressStatus === "attempted";
      else if (statusFilter === "bookmarked") matchStatus = Boolean(prog?.bookmarked);
      else if (statusFilter === "noted") matchStatus = Boolean(prog?.notes.trim());
      else if (statusFilter === "review") matchStatus = isReviewDue(prog);
      else if (statusFilter === "unsolved") matchStatus = progressStatus !== "solved";

      return matchSearch && matchDifficulty && matchTopic && matchCompany && matchStatus;
    });

    const map = new Map<string, Map<string, Problem[]>>();
    for (const p of sortProblems(filtered, progressMap, sortBy)) {
      const baseTopic = p.topic.split('/')[0].trim();
      const subTopic = p.difficulty;

      if (!map.has(baseTopic)) map.set(baseTopic, new Map());
      const subMap = map.get(baseTopic)!;
      if (!subMap.has(subTopic)) subMap.set(subTopic, []);
      subMap.get(subTopic)!.push(p);
    }
    return map;
  }, [problems, searchQuery, difficultyFilter, statusFilter, topicFilter, companyFilter, progressMap, sortBy]);

  const orderedTopics = useMemo(() => {
    const known = TOPIC_ORDER.filter((t) => grouped.has(t));
    const unknown = [...grouped.keys()]
      .filter((t) => !TOPIC_ORDER.includes(t))
      .sort();
    return [...known, ...unknown];
  }, [grouped]);

  const totalSolved = useMemo(
    () => problems.filter((p) => progressMap[p._id]?.solved).length,
    [problems, progressMap],
  );

  if (orderedTopics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-white/30">
        <span className="text-4xl mb-3">🔍</span>
        <p className="text-sm">No problems match your filters.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Overall progress bar */}
      <div className="flex items-center gap-4 px-1 pb-2">
        <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 transition-all duration-700"
            style={{
              width: `${problems.length > 0 ? (totalSolved / problems.length) * 100 : 0}%`,
            }}
          />
        </div>
        <span className="text-xs font-mono text-white/40 shrink-0">
          {totalSolved} / {problems.length} solved
        </span>
      </div>

      {/* Category sections */}
      {orderedTopics.map((topic, idx) => {
        const subMap = grouped.get(topic)!;
        const allProblemsInTopic = Array.from(subMap.values()).flat();
        return (
          <CategorySection
            key={topic}
            stepNumber={idx + 1}
            topic={topic}
            subsections={subMap}
            problems={allProblemsInTopic}
            progressMap={progressMap}
            onToggleSolved={onToggleSolved}
            onToggleBookmark={onToggleBookmark}
          />
        );
      })}
    </div>
  );
}
