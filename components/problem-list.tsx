"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Bookmark, Search } from "lucide-react";
import { Problem, Progress } from "@/types";
import { deriveProgressStatus, isReviewDue } from "@/lib/progress-insights";
import { matchesTopic } from "@/lib/problem-filters";
import { ProblemDetailsDrawer } from "./problem-details-drawer";
import { cn } from "@/lib/utils";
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
}

const DIFFICULTY_ORDER: Record<Problem["difficulty"], number> = {
  Easy: 0,
  Medium: 1,
  Hard: 2,
};

function matchesCompany(problemCompanies: string[] | undefined, selectedCompany: string) {
  if (!selectedCompany) return true;
  const normalized = selectedCompany.trim().toLowerCase();
  return Boolean(problemCompanies?.some((c) => c.trim().toLowerCase() === normalized));
}

function sortProblems(problems: Problem[], progressMap: Record<string, Progress>, sortBy: string) {
  const sorted = [...problems];
  sorted.sort((a, b) => {
    if (sortBy === "updated_desc") {
      const aTime = progressMap[a._id]?.updatedAt ? new Date(progressMap[a._id].updatedAt).getTime() : 0;
      const bTime = progressMap[b._id]?.updatedAt ? new Date(progressMap[b._id].updatedAt).getTime() : 0;
      return bTime - aTime || a.order - b.order;
    }
    if (sortBy === "difficulty") {
      return DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty] || a.order - b.order;
    }
    if (sortBy === "title") {
      return a.title.localeCompare(b.title) || a.order - b.order;
    }
    return a.order - b.order;
  });
  return sorted;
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
}: ProblemListProps) {
  const filteredProblems = useMemo(() => {
    return sortProblems(
      problems.filter((p) => {
        const prog = progressMap[p._id];
        const progressStatus = deriveProgressStatus(prog);
        const search = searchQuery.trim().toLowerCase();
        const matchSearch = !search || p.title.toLowerCase().includes(search) || p.topic.toLowerCase().includes(search) || p.companies?.some(c => c.toLowerCase().includes(search));
        const matchDiff = difficultyFilter === "All" || p.difficulty === difficultyFilter;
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

        return matchSearch && matchDiff && matchTopic && matchCompany && matchStatus;
      }),
      progressMap,
      sortBy
    );
  }, [problems, searchQuery, difficultyFilter, statusFilter, topicFilter, companyFilter, progressMap, sortBy]);

  const totalSolved = problems.filter((p) => progressMap[p._id]?.solved).length;

  if (filteredProblems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-in fade-in slide-in-from-bottom-4">
        <div className="relative mb-6">
          <div className="absolute inset-0 h-20 w-20 bg-primary/20 blur-2xl rounded-full" />
          <div className="relative p-6 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm">
            <Search className="h-10 w-10 text-muted-foreground" />
          </div>
        </div>
        <h3 className="text-xl font-bold text-white mb-2">No Problems Found</h3>
        <p className="text-muted-foreground max-w-xs mb-8">
          Try adjusting your filters, search terms, or clear them to start over.
        </p>
        <Button
          onClick={() => clearFilters?.()}
          className="rounded-xl bg-primary hover:bg-primary/90 text-white px-6 transition-all hover:scale-105 active:scale-95"
        >
          Reset Filters
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 px-1">
        <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${problems.length > 0 ? (totalSolved / problems.length) * 100 : 0}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="h-full rounded-full bg-gradient-to-r from-primary via-accent to-primary"
          />
        </div>
        <span className="text-xs font-mono text-white/40 shrink-0">
          {totalSolved} / {problems.length} solved
        </span>
      </div>

      <div className="relative overflow-x-auto rounded-2xl border border-white/10 bg-navy-800/40 backdrop-blur-sm shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead className="bg-white/5">
            <tr className="text-muted-foreground text-[11px] uppercase tracking-widest font-bold border-b border-white/10">
              <th className="px-6 py-4 w-16">Status</th>
              <th className="px-6 py-4">Problem</th>
              <th className="px-6 py-4">Difficulty</th>
              <th className="px-6 py-4">Topic</th>
              <th className="px-6 py-4">Companies</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence mode="popLayout">
              {filteredProblems.map((p, i) => {
                const prog = progressMap[p._id];
                return (
                  <motion.tr
                    key={p._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ delay: i * 0.03 }}
                    className="group border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <button
                        onClick={() => onToggleSolved(p._id, !!prog?.solved)}
                        className={cn(
                          "h-5 w-5 rounded-full border-2 transition-all",
                          prog?.solved
                            ? "bg-success border-success shadow-[0_0_8px_rgba(34,197,94,0.5)]"
                            : "border-white/20 hover:border-primary/50"
                        )}
                      >
                        {prog?.solved && <CheckCircle2 className="h-3 w-3 text-white" />}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-white group-hover:text-primary transition-colors">
                          {p.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono uppercase">ID: {p._id.slice(-6)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border",
                        p.difficulty === "Easy" ? "bg-success/10 text-success border-success/20" :
                        p.difficulty === "Medium" ? "bg-warning/10 text-warning border-warning/20" :
                        "bg-danger/10 text-danger border-danger/20"
                      )}>
                        {p.difficulty}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-muted-foreground group-hover:text-white transition-colors">
                        {p.topic}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {p.companies?.slice(0, 3).map(c => (
                          <span key={c} className="px-1.5 py-0.5 rounded-sm bg-white/5 border border-white/10 text-[10px] text-muted-foreground">
                            {c}
                          </span>
                        ))}
                        {p.companies && p.companies.length > 3 && (
                          <span className="text-[10px] text-muted-foreground">+{p.companies.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onToggleBookmark(p._id, !!prog?.bookmarked)}
                          className={cn(
                            "p-2 rounded-lg transition-colors",
                            prog?.bookmarked ? "text-accent bg-accent/10" : "text-muted-foreground hover:text-white bg-white/5"
                          )}
                        >
                          <Bookmark className="h-4 w-4" />
                        </button>
                        <ProblemDetailsDrawer problem={p} progress={prog} />
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}
