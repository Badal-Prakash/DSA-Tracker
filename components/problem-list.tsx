"use client";

import { useMemo } from "react";
import { CategorySection } from "./CategorySection";

interface Problem {
  _id: string;
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
}
type SheetType = "a2z" | "sde" | "core";

interface ProblemProgress {
  problemId: string;
  solved: boolean;
  bookmarked: boolean;
  notes?: string;
}

interface ProblemListProps {
  problems: Problem[];
  progressMap: Record<string, ProblemProgress>;
  onToggleSolved: (problemId: string, current: boolean) => void;
  onToggleBookmark: (problemId: string, current: boolean) => void;
  searchQuery?: string;
  difficultyFilter?: string;
  sheet?: SheetType; // ← add this line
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

export function ProblemList({
  problems,
  progressMap,
  onToggleSolved,
  onToggleBookmark,
  searchQuery = "",
  difficultyFilter = "All",
}: ProblemListProps) {
  const grouped = useMemo(() => {
    const filtered = problems.filter((p) => {
      const matchSearch =
        !searchQuery ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchDifficulty =
        difficultyFilter === "All" || p.difficulty === difficultyFilter;
      return matchSearch && matchDifficulty;
    });

    const map = new Map<string, Map<string, Problem[]>>();
    for (const p of filtered) {
      const parts = p.topic.split('/');
      const baseTopic = parts[0].trim();
      const subTopic = parts.length > 1 ? parts.slice(1).join('/').trim() : "General";

      if (!map.has(baseTopic)) map.set(baseTopic, new Map());
      const subMap = map.get(baseTopic)!;
      if (!subMap.has(subTopic)) subMap.set(subTopic, []);
      subMap.get(subTopic)!.push(p);
    }
    return map;
  }, [problems, searchQuery, difficultyFilter]);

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
