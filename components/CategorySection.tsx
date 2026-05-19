"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Bookmark,
  ExternalLink,
} from "lucide-react";

interface Problem {
  _id: string;
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
}

interface ProblemProgress {
  problemId: string;
  solved: boolean;
  bookmarked: boolean;
  notes?: string;
}

interface CategorySectionProps {
  stepNumber: number;
  topic: string;
  problems: Problem[];
  subsections?: Map<string, Problem[]>;
  progressMap: Record<string, ProblemProgress>;
  onToggleSolved: (problemId: string, current: boolean) => void;
  onToggleBookmark: (problemId: string, current: boolean) => void;
}

const difficultyConfig = {
  Easy: { label: "Easy", className: "text-emerald-400 bg-emerald-400/10 border border-emerald-400/20" },
  Medium: { label: "Med", className: "text-amber-400 bg-amber-400/10 border border-amber-400/20" },
  Hard: { label: "Hard", className: "text-rose-400 bg-rose-400/10 border border-rose-400/20" },
};

export function CategorySection({
  stepNumber,
  topic,
  problems,
  subsections,
  progressMap,
  onToggleSolved,
  onToggleBookmark,
}: CategorySectionProps) {
  const [isOpen, setIsOpen] = useState(stepNumber <= 2);
  const solvedCount = problems.filter((p) => progressMap[p._id]?.solved).length;
  const total = problems.length;
  const progress = total > 0 ? (solvedCount / total) * 100 : 0;

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#111318] overflow-hidden shadow-lg shadow-black/20">
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 hover:bg-white/[0.03] transition-colors group"
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 shrink-0">
          <span className="text-xs font-bold text-indigo-400 font-mono">{String(stepNumber).padStart(2, "0")}</span>
        </div>
        <div className="flex-1 text-left min-w-0">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-white/90 text-sm tracking-wide">{topic}</span>
            <span className="text-xs text-white/30 font-mono">{solvedCount}/{total}</span>
          </div>
          <div className="mt-1.5 h-1 w-48 max-w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {solvedCount === total && total > 0 && (
            <span className="text-xs text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-400/10 border border-emerald-400/20">Done</span>
          )}
          {isOpen ? <ChevronDown className="w-4 h-4 text-white/30 group-hover:text-white/50 transition-colors" /> : <ChevronRight className="w-4 h-4 text-white/30 group-hover:text-white/50 transition-colors" />}
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-white/[0.06]">
          <div className="flex flex-col">
            {subsections ? (
              Array.from(subsections.entries()).map(([subTopic, subProblems]) => (
                <div key={subTopic} className="flex flex-col">
                  <div className="px-5 py-3 bg-white/[0.02] border-b border-white/[0.04]">
                    <span className="text-xs font-semibold text-white/50 uppercase tracking-wider">{subTopic}</span>
                  </div>
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-white/[0.03]">
                      {subProblems.map((problem, idx) => {
                        const prog = progressMap[problem._id];
                        const solved = prog?.solved ?? false;
                        const bookmarked = prog?.bookmarked ?? false;
                        const diff = difficultyConfig[problem.difficulty] ?? difficultyConfig.Medium;
                        return (
                          <tr key={problem._id} className={`group/row transition-colors hover:bg-white/[0.025] ${solved ? "bg-emerald-500/[0.03]" : ""}`}>
                            <td className="px-5 py-3">
                              <button onClick={() => onToggleSolved(problem._id, solved)} className="transition-transform hover:scale-110 active:scale-95">
                                {solved ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Circle className="w-5 h-5 text-white/20 hover:text-white/50 transition-colors" />}
                              </button>
                            </td>
                            <td className="px-3 py-3"><span className="text-xs text-white/25 font-mono">{idx + 1}</span></td>
                            <td className="px-3 py-3">
                              <span className={`font-medium transition-colors ${solved ? "text-white/40 line-through decoration-white/20" : "text-white/80"}`}>
                                {problem.title}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${diff.className}`}>{diff.label}</span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-end gap-3">
                                <button onClick={() => onToggleBookmark(problem._id, bookmarked)} className="transition-transform hover:scale-110 active:scale-95" title="Bookmark">
                                  <Bookmark className={`w-4 h-4 transition-colors ${bookmarked ? "text-amber-400 fill-amber-400" : "text-white/20 hover:text-white/50"}`} />
                                </button>
                                <a href={problem.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium hover:bg-indigo-500/20 transition-colors">
                                  Solve <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))
            ) : (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-white/[0.03]">
                  {problems.map((problem, idx) => {
                    const prog = progressMap[problem._id];
                    const solved = prog?.solved ?? false;
                    const bookmarked = prog?.bookmarked ?? false;
                    const diff = difficultyConfig[problem.difficulty] ?? difficultyConfig.Medium;
                    return (
                      <tr key={problem._id} className={`group/row transition-colors hover:bg-white/[0.025] ${solved ? "bg-emerald-500/[0.03]" : ""}`}>
                        <td className="px-5 py-3">
                          <button onClick={() => onToggleSolved(problem._id, solved)} className="transition-transform hover:scale-110 active:scale-95">
                            {solved ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Circle className="w-5 h-5 text-white/20 hover:text-white/50 transition-colors" />}
                          </button>
                        </td>
                        <td className="px-3 py-3"><span className="text-xs text-white/25 font-mono">{idx + 1}</span></td>
                        <td className="px-3 py-3">
                          <span className={`font-medium transition-colors ${solved ? "text-white/40 line-through decoration-white/20" : "text-white/80"}`}>
                            {problem.title}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${diff.className}`}>{diff.label}</span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button onClick={() => onToggleBookmark(problem._id, bookmarked)} className="transition-transform hover:scale-110 active:scale-95" title="Bookmark">
                              <Bookmark className={`w-4 h-4 transition-colors ${bookmarked ? "text-amber-400 fill-amber-400" : "text-white/20 hover:text-white/50"}`} />
                            </button>
                            <a href={problem.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium hover:bg-indigo-500/20 transition-colors">
                              Solve <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
