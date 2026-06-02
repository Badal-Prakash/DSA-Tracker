"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthUser } from "@/hooks/use-auth-user";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { SHEET_LABEL_MAP, SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { ALL_PROBLEMS_QUERY_KEY, getProblemSheetQueryKey } from "@/lib/problem-queries";
import { X, Plus, ExternalLink, Loader2, Upload, AlertCircle } from "lucide-react";

interface SheetHeaderProps {
  type: string;
}

const SHEET_META: Record<string, { description: string; badge?: string }> = {
  a2z: { description: "The complete A2Z roadmap — 450+ problems from basics to advanced.", badge: "Striver" },
  sde: { description: "Top SDE interview problems hand-picked by experts." },
  core: { description: "75 must-solve problems to crack any tech interview." },
  babbar: { description: "150 curated problems with detailed explanations." },
};

interface AddProblemForm {
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  companies: string;
}

const EMPTY_FORM: AddProblemForm = {
  title: "",
  link: "",
  difficulty: "Medium",
  topic: "",
  companies: "",
};

const JSON_PLACEHOLDER = `[
  {
    "title": "Two Sum",
    "link": "https://leetcode.com/problems/two-sum",
    "difficulty": "Easy",
    "topic": "Arrays",
    "companies": ["Google", "Amazon"]
  }
]`;

type TabType = "form" | "json";

export function SheetHeader({ type }: SheetHeaderProps) {
  const { data: user } = useAuthUser();
  const queryClient = useQueryClient();
  const { data: stats } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("form");
  const [form, setForm] = useState<AddProblemForm>(EMPTY_FORM);
  const [jsonText, setJsonText] = useState("");
  const [jsonParseError, setJsonParseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const label = SHEET_LABEL_MAP[type as SheetType] ?? `${type} Sheet`;
  const meta = SHEET_META[type] ?? { description: "Curated practice problems." };
  // Resolve the DB sheet slug (e.g. "a2z" → "Striver A2Z")
  const sheetSlug = SHEET_SLUG_MAP[type as SheetType] ?? type;

  const sheetBreakdown = stats?.sheetBreakdown ?? [];
  const sheetData = sheetBreakdown.find((s) => s.sheet === type || s.label === label);

  const solved = sheetData?.solved ?? 0;
  const total = sheetData?.total ?? stats?.totalProblems ?? 0;
  const attempted = sheetData?.attempted ?? 0;
  const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
  const remaining = total - solved;

  const easyCount = stats?.easyCount ?? 0;
  const mediumCount = stats?.mediumCount ?? 0;
  const hardCount = stats?.hardCount ?? 0;
  const diffTotal = easyCount + mediumCount + hardCount || 1;

  function openModal() {
    setForm(EMPTY_FORM);
    setJsonText("");
    setJsonParseError(null);
    setError(null);
    setSuccessCount(null);
    setActiveTab("form");
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
  }

  function setField<K extends keyof AddProblemForm>(key: K, value: AddProblemForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleJsonChange(val: string) {
    setJsonText(val);
    setJsonParseError(null);
    if (!val.trim()) return;
    try {
      const parsed = JSON.parse(val);
      if (!Array.isArray(parsed)) {
        setJsonParseError("JSON must be an array of problem objects.");
      }
    } catch {
      setJsonParseError("Invalid JSON — check for missing quotes or commas.");
    }
  }

  async function submitSingle() {
    if (!form.title.trim()) { setError("Title is required."); return; }
    if (!form.link.trim()) { setError("LeetCode link is required."); return; }
    if (!form.topic.trim()) { setError("Topic is required."); return; }

    setError(null);
    setSubmitting(true);
    try {
      await fetchJson("/api/problems", "Failed to add problem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          link: form.link.trim(),
          difficulty: form.difficulty,
          topic: form.topic.trim(),
          companies: form.companies.split(",").map((c) => c.trim()).filter(Boolean),
          sheet: sheetSlug,
        }),
      });
      setSuccessCount(1);
      queryClient.invalidateQueries({ queryKey: getProblemSheetQueryKey(type as SheetType) });
      queryClient.invalidateQueries({ queryKey: ALL_PROBLEMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setTimeout(() => setModalOpen(false), 1400);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitJson() {
    if (!jsonText.trim()) { setError("Paste your JSON first."); return; }

    type JsonProblem = Record<string, unknown>;
    let parsed: JsonProblem[];
    try {
      const raw: unknown = JSON.parse(jsonText);
      if (!Array.isArray(raw)) throw new Error("Not an array");
      parsed = raw as JsonProblem[];
    } catch {
      setError("Invalid JSON. Fix the errors shown above.");
      return;
    }

    if (parsed.length === 0) { setError("Array is empty — add at least one problem."); return; }

    const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
    type Difficulty = typeof DIFFICULTIES[number];

    const required = ["title", "link", "topic"] as const;
    for (let i = 0; i < parsed.length; i++) {
      const p = parsed[i];
      for (const field of required) {
        const val = p[field];
        if (typeof val !== "string" || !val.trim()) {
          setError(`Problem at index ${i} is missing "${field}".`);
          return;
        }
      }
      const diff = p.difficulty;
      if (diff !== undefined && (typeof diff !== "string" || !(DIFFICULTIES as readonly string[]).includes(diff))) {
        setError(`Problem at index ${i} has invalid difficulty "${diff}". Use Easy, Medium, or Hard.`);
        return;
      }
    }

    setError(null);
    setSubmitting(true);
    try {
      const problems = parsed.map((p) => ({
        title: String(p.title).trim(),
        link: String(p.link).trim(),
        difficulty: ((DIFFICULTIES as readonly string[]).includes(String(p.difficulty)) ? p.difficulty : "Medium") as Difficulty,
        topic: String(p.topic).trim(),
        companies: Array.isArray(p.companies) ? (p.companies as unknown[]).map(String) : [],
        sheet: sheetSlug,
      }));

      await fetchJson("/api/problems/bulk", "Failed to import problems", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problems }),
      });

      setSuccessCount(problems.length);
      queryClient.invalidateQueries({ queryKey: getProblemSheetQueryKey(type as SheetType) });
      queryClient.invalidateQueries({ queryKey: ALL_PROBLEMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setTimeout(() => setModalOpen(false), 1600);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="rounded-xl border border-white/[0.06] bg-[#141923] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-base font-bold text-white">{label}</h1>
              {meta.badge && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 font-semibold">
                  {meta.badge}
                </span>
              )}
            </div>
            <p className="text-xs text-white/35">{meta.description}</p>
          </div>
          {user?.role === "admin" && (
          <button
            onClick={openModal}
            className="flex items-center gap-1.5 h-7 px-3 text-[11px] rounded-lg bg-blue-500 text-white hover:bg-blue-400 transition-colors font-medium"
          >
            <Plus className="h-3 w-3" />
            Add Problem
          </button>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg bg-[#0d1117] border border-white/[0.05] p-3">
            <p className="text-[10px] text-white/30 mb-1">Total Problems</p>
            <p className="text-xl font-bold font-mono text-white">{total}</p>
          </div>

          <div className="rounded-lg bg-emerald-500/[0.06] border border-emerald-500/15 p-3">
            <p className="text-[10px] text-emerald-400/70 mb-1">Solved</p>
            <p className="text-xl font-bold font-mono text-emerald-400">{solved}</p>
            <p className="text-[9px] text-emerald-400/50 mt-0.5">{pct}% complete</p>
          </div>

          <div className="rounded-lg bg-amber-500/[0.06] border border-amber-500/15 p-3">
            <p className="text-[10px] text-amber-400/70 mb-1">Remaining</p>
            <p className="text-xl font-bold font-mono text-amber-400">{remaining}</p>
            <p className="text-[9px] text-amber-400/50 mt-0.5">{attempted} attempted</p>
          </div>

          <div className="rounded-lg bg-[#0d1117] border border-white/[0.05] p-3">
            <p className="text-[10px] text-white/30 mb-2">By difficulty</p>
            <div className="flex h-1 rounded-full overflow-hidden gap-px mb-2">
              <div
                className="bg-emerald-400 rounded-l-full"
                style={{ width: `${Math.round((easyCount / diffTotal) * 100)}%` }}
              />
              <div
                className="bg-amber-400"
                style={{ width: `${Math.round((mediumCount / diffTotal) * 100)}%` }}
              />
              <div className="bg-rose-400 rounded-r-full flex-1" />
            </div>
            <div className="flex gap-2 text-[9px]">
              <span className="text-emerald-400">{easyCount}E</span>
              <span className="text-amber-400">{mediumCount}M</span>
              <span className="text-rose-400">{hardCount}H</span>
            </div>
          </div>
        </div>
      </div>

      {/* Add Problem Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          <div className="relative w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#141923] shadow-2xl p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-white">Add Problem</h2>
                <p className="text-[11px] text-white/35 mt-0.5">Add custom problems to {label}</p>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-white/[0.06] text-white/40 hover:text-white/70 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            {successCount === null && (
              <div className="flex gap-1 mb-4 p-1 rounded-lg bg-[#0d1117] border border-white/[0.06]">
                {(["form", "json"] as TabType[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => { setActiveTab(tab); setError(null); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 h-7 rounded-md text-[11px] font-medium transition-colors ${
                      activeTab === tab
                        ? "bg-blue-500/15 border border-blue-500/30 text-blue-400"
                        : "text-white/35 hover:text-white/60"
                    }`}
                  >
                    {tab === "form" ? (
                      <><Plus className="h-3 w-3" /> Single</>
                    ) : (
                      <><Upload className="h-3 w-3" /> JSON Import</>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Success state */}
            {successCount !== null ? (
              <div className="flex flex-col items-center justify-center py-8 gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <Plus className="h-5 w-5 text-emerald-400 rotate-45" />
                </div>
                <p className="text-sm font-medium text-emerald-400">
                  {successCount === 1 ? "Problem added!" : `${successCount} problems imported!`}
                </p>
              </div>
            ) : activeTab === "form" ? (
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] text-white/40 mb-1 block">Problem Title *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setField("title", e.target.value)}
                    placeholder="Two Sum"
                    className="w-full h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-white/40 mb-1 block">LeetCode Link *</label>
                  <div className="relative">
                    <input
                      type="url"
                      value={form.link}
                      onChange={(e) => setField("link", e.target.value)}
                      placeholder="https://leetcode.com/problems/two-sum"
                      className="w-full h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] pl-3 pr-8 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
                    />
                    <ExternalLink className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-white/20 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-white/40 mb-1 block">Topic *</label>
                  <input
                    type="text"
                    value={form.topic}
                    onChange={(e) => setField("topic", e.target.value)}
                    placeholder="Arrays, Dynamic Programming, Graphs…"
                    className="w-full h-9 rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 text-xs text-white placeholder:text-white/20 outline-none focus:border-blue-500/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-white/40 mb-1 block">Difficulty</label>
                  <div className="flex gap-2">
                    {(["Easy", "Medium", "Hard"] as const).map((d) => (
                      <button
                        key={d}
                        onClick={() => setField("difficulty", d)}
                        className={`flex-1 h-8 rounded-lg text-[11px] font-medium border transition-colors ${
                          form.difficulty === d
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
                    Companies <span className="text-white/20">(optional, comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    value={form.companies}
                    onChange={(e) => setField("companies", e.target.value)}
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
                  <button onClick={closeModal} disabled={submitting} className="flex-1 h-9 rounded-lg border border-white/[0.08] bg-white/[0.03] text-xs text-white/50 hover:text-white/70 hover:border-white/15 transition-colors disabled:opacity-50">
                    Cancel
                  </button>
                  <button onClick={submitSingle} disabled={submitting} className="flex-1 h-9 rounded-lg bg-blue-500 text-xs text-white font-medium hover:bg-blue-400 transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5">
                    {submitting ? <><Loader2 className="h-3 w-3 animate-spin" />Adding…</> : "Add Problem"}
                  </button>
                </div>
              </div>
            ) : (
              /* JSON Import tab */
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] text-white/40 mb-1 block">
                    Paste JSON array of problems
                  </label>
                  <textarea
                    value={jsonText}
                    onChange={(e) => handleJsonChange(e.target.value)}
                    placeholder={JSON_PLACEHOLDER}
                    rows={10}
                    spellCheck={false}
                    className="w-full rounded-lg bg-[#0d1117] border border-white/[0.08] px-3 py-2.5 text-[11px] font-mono text-white/80 placeholder:text-white/15 outline-none focus:border-blue-500/50 transition-colors resize-none"
                  />
                </div>

                {/* Schema hint */}
                <div className="rounded-lg bg-white/[0.02] border border-white/[0.05] px-3 py-2.5">
                  <p className="text-[10px] text-white/30 mb-1.5 font-medium">Expected fields per object</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px]">
                    <span className="text-blue-400/70 font-mono">title <span className="text-white/25">string *</span></span>
                    <span className="text-blue-400/70 font-mono">link <span className="text-white/25">string *</span></span>
                    <span className="text-blue-400/70 font-mono">topic <span className="text-white/25">string *</span></span>
                    <span className="text-blue-400/70 font-mono">difficulty <span className="text-white/25">Easy|Medium|Hard</span></span>
                    <span className="text-blue-400/70 font-mono">companies <span className="text-white/25">string[]</span></span>
                  </div>
                </div>

                {jsonParseError && (
                  <div className="flex items-start gap-2 text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-px" />
                    {jsonParseError}
                  </div>
                )}

                {error && (
                  <p className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="flex gap-2">
                  <button onClick={closeModal} disabled={submitting} className="flex-1 h-9 rounded-lg border border-white/[0.08] bg-white/[0.03] text-xs text-white/50 hover:text-white/70 hover:border-white/15 transition-colors disabled:opacity-50">
                    Cancel
                  </button>
                  <button
                    onClick={submitJson}
                    disabled={submitting || Boolean(jsonParseError)}
                    className="flex-1 h-9 rounded-lg bg-blue-500 text-xs text-white font-medium hover:bg-blue-400 transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
                  >
                    {submitting ? <><Loader2 className="h-3 w-3 animate-spin" />Importing…</> : "Import Problems"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
