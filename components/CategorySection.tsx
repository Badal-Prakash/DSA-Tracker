"use client";

import { useState, useMemo } from "react";
import {
  ChevronRight,
  CheckCircle2,
  Circle,
  Bookmark,
  ExternalLink,
  FileText,
  Play,
  Pencil,
  Trash2,
  X,
  Loader2,
} from "lucide-react";
import { Problem, Progress } from "@/types";

import { deriveProgressStatus } from "@/lib/progress-insights";
import { cn } from "@/lib/utils";

interface CategorySectionProps {
  stepNumber: number;
  topic: string;
  problems: Problem[];
  progressMap: Record<string, Progress>;
  onToggleSolved: (problemId: string, current: boolean) => void;
  onToggleBookmark: (problemId: string, current: boolean) => void;
  defaultOpen?: boolean;
  isAdmin?: boolean;
  onEditProblem?: (
    problem: Problem,
    updates: Partial<Problem>,
  ) => Promise<void>;
  onDeleteProblem?: (problemId: string) => Promise<void>;
  allTopics?: string[];
}

const DIFF_CONFIG = {
  Easy: {
    label: "Easy",
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    dot: "bg-emerald-400",
  },
  Medium: {
    label: "Medium",
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    dot: "bg-amber-400",
  },
  Hard: {
    label: "Hard",
    badge: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    dot: "bg-rose-400",
  },
} as const;

const STATUS_CONFIG = {
  solved: {
    label: "Solved",
    dotClass: "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]",
    textClass: "text-emerald-400",
  },
  attempted: {
    label: "Attempted",
    dotClass: "bg-amber-400",
    textClass: "text-amber-400",
  },
  not_started: {
    label: "Unsolved",
    dotClass: "bg-white/20",
    textClass: "text-white/40",
  },
} as const;

// ─── Edit Modal ───────────────────────────────────────────────────────────────

interface EditProblemModalProps {
  problem: Problem;
  topicOptions: string[];
  onClose: () => void;
  onSave: (updates: Partial<Problem>) => Promise<void>;
}

function EditProblemModal({
  problem,
  topicOptions,
  onClose,
  onSave,
}: EditProblemModalProps) {
  const [title, setTitle] = useState(problem.title);
  const [link, setLink] = useState(problem.link);
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">(
    problem.difficulty,
  );
  const [topic, setTopic] = useState(problem.topic);
  const [companies, setCompanies] = useState(
    (problem.companies ?? []).join(", "),
  );
  const isCustom = topic !== "" && !topicOptions.includes(topic);
  const [useCustom, setUseCustom] = useState(isCustom);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!link.trim()) {
      setError("Link is required.");
      return;
    }
    if (!topic.trim()) {
      setError("Topic is required.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        link: link.trim(),
        difficulty,
        topic: topic.trim(),
        companies: companies
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#141923] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-white">Edit Problem</h2>
            <p className="text-[11px] text-white/35 mt-0.5 truncate max-w-xs">
              {problem.title}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg hover:bg-white/[0.06] text-white/40 hover:text-white/70 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[11px] text-white/40 mb-1 block">
              Problem Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>

          <div>
            <label className="text-[11px] text-white/40 mb-1 block">
              LeetCode Link *
            </label>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="w-full h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>

          <div>
            <label className="text-[11px] text-white/40 mb-1 block">
              Topic *
            </label>
            {!useCustom ? (
              <div className="flex gap-2">
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="flex-1 h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white outline-none focus:border-blue-500/50 transition-colors appearance-none cursor-pointer"
                >
                  <option value="" disabled>
                    Select a topic…
                  </option>
                  {topicOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustom(true);
                    setTopic("");
                  }}
                  className="h-9 px-3 rounded-lg border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/40 hover:text-white/70 hover:border-white/15 transition-colors whitespace-nowrap"
                >
                  + Custom
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Enter topic name…"
                  autoFocus
                  className="flex-1 h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => {
                    setUseCustom(false);
                    setTopic(problem.topic);
                  }}
                  className="h-9 px-3 rounded-lg border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/40 hover:text-white/70 hover:border-white/15 transition-colors"
                >
                  ← List
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="text-[11px] text-white/40 mb-1 block">
              Difficulty
            </label>
            <div className="flex gap-2">
              {(["Easy", "Medium", "Hard"] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`flex-1 h-8 rounded-lg text-[11px] font-medium border transition-colors ${
                    difficulty === d
                      ? d === "Easy"
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                        : d === "Medium"
                          ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                          : "bg-rose-500/15 border-rose-500/40 text-rose-400"
                      : "bg-[#0d1117] border-white/[0.06] text-white/30 hover:border-white/15"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] text-white/40 mb-1 block">
              Companies <span className="text-white/20">(comma-separated)</span>
            </label>
            <input
              type="text"
              value={companies}
              onChange={(e) => setCompanies(e.target.value)}
              placeholder="Google, Amazon, Meta"
              className="w-full h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>

          {error && (
            <p className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              disabled={submitting}
              className="flex-1 h-9 rounded-lg border border-white/[0.08] bg-white/[0.03] text-xs text-white/50 hover:text-white/70 hover:border-white/15 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={submitting}
              className="flex-1 h-9 rounded-lg bg-blue-500 text-xs text-white font-medium hover:bg-blue-400 transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Problem Row ──────────────────────────────────────────────────────────────

function ProblemRow({
  problem,
  progress,
  onToggleSolved,
  onToggleBookmark,
  isAdmin,
  onEdit,
  onDelete,
}: {
  problem: Problem;
  progress?: Progress;
  onToggleSolved: (id: string, current: boolean) => void;
  onToggleBookmark: (id: string, current: boolean) => void;
  isAdmin?: boolean;
  onEdit?: (problem: Problem) => void;
  onDelete?: (problem: Problem) => void;
}) {
  const isSolved = progress?.solved ?? false;
  const isBookmarked = progress?.bookmarked ?? false;
  const status = deriveProgressStatus(progress);
  const diff =
    DIFF_CONFIG[problem.difficulty as keyof typeof DIFF_CONFIG] ??
    DIFF_CONFIG.Medium;
  const statusCfg = STATUS_CONFIG[status];

  const gridCols = isAdmin
    ? "grid-cols-[40px_100px_1fr_80px_110px_32px_32px_32px_32px_32px]"
    : "grid-cols-[40px_100px_1fr_80px_110px_32px_32px_32px]";

  return (
    <div
      className={`group grid ${gridCols} items-center gap-2 px-4 py-2.5 border-b border-white/[0.03] last:border-0 hover:bg-white/[0.02] transition-colors`}
    >
      {/* Solve toggle */}
      <button
        onClick={() => onToggleSolved(problem._id, isSolved)}
        title={isSolved ? "Mark unsolved" : "Mark solved"}
        className={cn(
          "h-7 w-7 rounded-lg border flex items-center justify-center transition-all duration-150",
          isSolved
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.25)]"
            : "border-white/10 bg-white/[0.03] text-white/30 hover:border-blue-500/40 hover:text-blue-400 hover:bg-blue-500/5",
        )}
      >
        {isSolved ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : (
          <Circle className="h-3.5 w-3.5" />
        )}
      </button>

      {/* Status */}
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "h-1.5 w-1.5 rounded-full flex-shrink-0",
            statusCfg.dotClass,
          )}
        />
        <span className={cn("text-[10px] font-medium", statusCfg.textClass)}>
          {statusCfg.label}
        </span>
      </div>

      {/* Problem name */}
      <div className="min-w-0 flex items-center gap-2">
        <span className="text-[13px] font-semibold text-white/90 truncate group-hover:text-white transition-colors">
          {problem.name || problem.title}
        </span>
        {problem.link && (
          <a
            href={problem.link}
            target="_blank"
            rel="noopener noreferrer"
            className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
          >
            <ExternalLink className="h-3 w-3 text-white/30 hover:text-blue-400 transition-colors" />
          </a>
        )}
      </div>

      {/* Difficulty */}
      <div>
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border",
            diff.badge,
          )}
        >
          {diff.label}
        </span>
      </div>

      {/* Topic */}
      <span className="text-[11px] text-white/30 truncate group-hover:text-white/50 transition-colors">
        {problem.topic || problem.category || "—"}
      </span>

      {/* LC link */}
      <a
        href={problem.link || "#"}
        target="_blank"
        rel="noopener noreferrer"
        title="Solve"
        className={cn(
          "h-7 w-7 rounded-lg border flex items-center justify-center transition-all",
          problem.link
            ? "border-blue-500/20 bg-blue-500/5 text-blue-400 hover:bg-blue-500/15 hover:border-blue-500/40"
            : "border-white/5 bg-transparent text-white/10 cursor-not-allowed",
        )}
        onClick={!problem.link ? (e) => e.preventDefault() : undefined}
      >
        <Play className="h-3 w-3 fill-current" />
      </a>

      {/* Bookmark */}
      <button
        onClick={() => onToggleBookmark(problem._id, isBookmarked)}
        title={isBookmarked ? "Remove bookmark" : "Bookmark"}
        className={cn(
          "h-7 w-7 rounded-lg border flex items-center justify-center transition-all",
          isBookmarked
            ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
            : "border-white/10 bg-white/[0.03] text-white/30 hover:border-amber-500/30 hover:text-amber-400 hover:bg-amber-500/5",
        )}
      >
        <Bookmark
          className={cn("h-3.5 w-3.5", isBookmarked && "fill-current")}
        />
      </button>

      {/* Notes */}
      <button
        title="Open notes drawer"
        className="h-7 w-7 rounded-lg border border-white/10 bg-white/[0.03] text-white/30 hover:border-blue-500/30 hover:text-blue-400 hover:bg-blue-500/5 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
      >
        <FileText className="h-3.5 w-3.5" />
      </button>

      {/* Admin: Edit */}
      {isAdmin && (
        <button
          onClick={() => onEdit?.(problem)}
          title="Edit problem"
          className="h-7 w-7 rounded-lg border border-white/10 bg-white/[0.03] text-white/30 hover:border-violet-500/30 hover:text-violet-400 hover:bg-violet-500/5 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
        >
          <Pencil className="h-3 w-3" />
        </button>
      )}

      {/* Admin: Delete */}
      {isAdmin && (
        <button
          onClick={() => onDelete?.(problem)}
          title="Delete problem"
          className="h-7 w-7 rounded-lg border border-white/10 bg-white/[0.03] text-white/30 hover:border-rose-500/30 hover:text-rose-400 hover:bg-rose-500/5 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

// ─── Diff Subsection ──────────────────────────────────────────────────────────

function DiffSubsection({
  difficulty,
  problems,
  progressMap,
  onToggleSolved,
  onToggleBookmark,
  isAdmin,
  onEdit,
  onDelete,
}: {
  difficulty: "Easy" | "Medium" | "Hard";
  problems: Problem[];
  progressMap: Record<string, Progress>;
  onToggleSolved: (id: string, current: boolean) => void;
  onToggleBookmark: (id: string, current: boolean) => void;
  isAdmin?: boolean;
  onEdit?: (problem: Problem) => void;
  onDelete?: (problem: Problem) => void;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const cfg = DIFF_CONFIG[difficulty];
  const solvedCount = problems.filter((p) => progressMap[p._id]?.solved).length;

  return (
    <div>
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-4 py-1.5 bg-white/[0.015] border-b border-white/[0.04] hover:bg-white/[0.025] transition-colors group/sub"
      >
        <div
          className={cn("h-1.5 w-1.5 rounded-full flex-shrink-0", cfg.dot)}
        />
        <span
          className={cn(
            "text-[10px] font-semibold uppercase tracking-wider",
            difficulty === "Easy"
              ? "text-emerald-400/70"
              : difficulty === "Medium"
                ? "text-amber-400/70"
                : "text-rose-400/70",
          )}
        >
          {difficulty}
        </span>
        <span className="text-[10px] text-white/20 font-mono ml-1">
          {solvedCount}/{problems.length}
        </span>
        <div className="flex-1" />
        <ChevronRight
          className={cn(
            "h-3 w-3 text-white/20 transition-transform",
            isOpen && "rotate-90",
          )}
        />
      </button>

      {isOpen && (
        <div>
          {problems.map((problem) => (
            <ProblemRow
              key={problem._id}
              problem={problem}
              progress={progressMap[problem._id]}
              onToggleSolved={onToggleSolved}
              onToggleBookmark={onToggleBookmark}
              isAdmin={isAdmin}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Category Section ─────────────────────────────────────────────────────────

export function CategorySection({
  stepNumber,
  topic,
  problems,
  progressMap,
  onToggleSolved,
  onToggleBookmark,
  defaultOpen = false,
  isAdmin,
  onEditProblem,
  onDeleteProblem,
  allTopics = [],
}: CategorySectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [editingProblem, setEditingProblem] = useState<Problem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const solvedCount = problems.filter((p) => progressMap[p._id]?.solved).length;
  const total = problems.length;
  const pct = total > 0 ? Math.round((solvedCount / total) * 100) : 0;
  const isDone = solvedCount === total && total > 0;

  const easyCount = problems.filter((p) => p.difficulty === "Easy").length;
  const medCount = problems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = problems.filter((p) => p.difficulty === "Hard").length;

  const byDiff = useMemo(() => {
    const easy = problems.filter((p) => p.difficulty === "Easy");
    const medium = problems.filter((p) => p.difficulty === "Medium");
    const hard = problems.filter((p) => p.difficulty === "Hard");
    return { easy, medium, hard };
  }, [problems]);

  const hasMultipleDiffs =
    [byDiff.easy, byDiff.medium, byDiff.hard].filter((arr) => arr.length > 0)
      .length > 1;

  async function handleDelete(problem: Problem) {
    if (!window.confirm(`Delete "${problem.title}"? This cannot be undone.`))
      return;
    setDeletingId(problem._id);
    try {
      await onDeleteProblem?.(problem._id);
    } finally {
      setDeletingId(null);
    }
  }

  const colHeaders = isAdmin
    ? [
        "Solve",
        "Status",
        "Problem Name",
        "Difficulty",
        "Topic",
        "LC",
        "★",
        "📝",
        "✏️",
        "🗑️",
      ]
    : [
        "Solve",
        "Status",
        "Problem Name",
        "Difficulty",
        "Topic",
        "LC",
        "★",
        "📝",
      ];

  const gridCols = isAdmin
    ? "grid-cols-[40px_100px_1fr_80px_110px_32px_32px_32px_32px_32px]"
    : "grid-cols-[40px_100px_1fr_80px_110px_32px_32px_32px]";

  return (
    <>
      <div className="rounded-xl border border-white/[0.06] bg-[#141923] overflow-hidden">
        {/* Section header */}
        <button
          onClick={() => setIsOpen((v) => !v)}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center justify-center h-6 w-6 rounded-md bg-blue-500/10 border border-blue-500/20 flex-shrink-0">
            <span className="text-[9px] font-bold text-blue-400 font-mono">
              {String(stepNumber).padStart(2, "0")}
            </span>
          </div>

          <div className="flex-1 flex items-center gap-3 text-left min-w-0">
            <span className="text-[13px] font-semibold text-white/90 truncate">
              {topic}
            </span>
            <span className="text-[10px] text-white/30 font-mono flex-shrink-0">
              {solvedCount}/{total}
            </span>
            {isDone && (
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold flex-shrink-0">
                ✓ Done
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
            {easyCount > 0 && (
              <span className="text-[9px] px-1.5 py-0.5 rounded border bg-emerald-500/8 border-emerald-500/15 text-emerald-400/70 font-mono">
                {easyCount}E
              </span>
            )}
            {medCount > 0 && (
              <span className="text-[9px] px-1.5 py-0.5 rounded border bg-amber-500/8 border-amber-500/15 text-amber-400/70 font-mono">
                {medCount}M
              </span>
            )}
            {hardCount > 0 && (
              <span className="text-[9px] px-1.5 py-0.5 rounded border bg-rose-500/8 border-rose-500/15 text-rose-400/70 font-mono">
                {hardCount}H
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
            <div className="w-20 h-1 rounded-full bg-white/[0.06]">
              <div
                className={cn(
                  "h-1 rounded-full transition-all duration-500",
                  pct === 100
                    ? "bg-emerald-400"
                    : "bg-gradient-to-r from-blue-500 to-violet-500",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[10px] text-white/30 font-mono w-7 text-right">
              {pct}%
            </span>
          </div>

          <ChevronRight
            className={cn(
              "h-3.5 w-3.5 text-white/25 flex-shrink-0 transition-transform duration-200",
              isOpen && "rotate-90",
            )}
          />
        </button>

        {isOpen && (
          <div className="border-t border-white/[0.05]">
            {/* Column headers */}
            <div
              className={`grid ${gridCols} items-center gap-2 px-4 py-2 bg-white/[0.02] border-b border-white/[0.04]`}
            >
              {colHeaders.map((h) => (
                <span
                  key={h}
                  className="text-[9px] font-semibold text-white/20 uppercase tracking-wider text-center first:text-left [&:nth-child(3)]:text-left [&:nth-child(2)]:text-left"
                >
                  {h}
                </span>
              ))}
            </div>

            {hasMultipleDiffs ? (
              <>
                {byDiff.easy.length > 0 && (
                  <DiffSubsection
                    difficulty="Easy"
                    problems={byDiff.easy}
                    progressMap={progressMap}
                    onToggleSolved={onToggleSolved}
                    onToggleBookmark={onToggleBookmark}
                    isAdmin={isAdmin}
                    onEdit={setEditingProblem}
                    onDelete={handleDelete}
                  />
                )}
                {byDiff.medium.length > 0 && (
                  <DiffSubsection
                    difficulty="Medium"
                    problems={byDiff.medium}
                    progressMap={progressMap}
                    onToggleSolved={onToggleSolved}
                    onToggleBookmark={onToggleBookmark}
                    isAdmin={isAdmin}
                    onEdit={setEditingProblem}
                    onDelete={handleDelete}
                  />
                )}
                {byDiff.hard.length > 0 && (
                  <DiffSubsection
                    difficulty="Hard"
                    problems={byDiff.hard}
                    progressMap={progressMap}
                    onToggleSolved={onToggleSolved}
                    onToggleBookmark={onToggleBookmark}
                    isAdmin={isAdmin}
                    onEdit={setEditingProblem}
                    onDelete={handleDelete}
                  />
                )}
              </>
            ) : (
              problems.map((problem) => (
                <ProblemRow
                  key={problem._id}
                  problem={
                    deletingId === problem._id
                      ? { ...problem, title: "Deleting…" }
                      : problem
                  }
                  progress={progressMap[problem._id]}
                  onToggleSolved={onToggleSolved}
                  onToggleBookmark={onToggleBookmark}
                  isAdmin={isAdmin}
                  onEdit={setEditingProblem}
                  onDelete={handleDelete}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingProblem && (
        <EditProblemModal
          problem={editingProblem}
          topicOptions={allTopics}
          onClose={() => setEditingProblem(null)}
          onSave={(updates) =>
            onEditProblem?.(editingProblem, updates) ?? Promise.resolve()
          }
        />
      )}
    </>
  );
}
