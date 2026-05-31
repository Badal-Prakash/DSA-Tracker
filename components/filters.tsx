"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { fetchJson } from "@/lib/client-fetch";
import { getTopicOptions, matchesTopic } from "@/lib/problem-filters";
import { Problem, StatusFilter, ProblemSortBy } from "@/types";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUrlFilters } from "@/hooks/use-url-filters";

const SEARCH_DEBOUNCE_MS = 300;

interface FiltersProps {
  sheet: SheetType;
}

export function Filters({ sheet }: FiltersProps) {
  const { filters, setFilters, clearFilters } = useUrlFilters();

  // Local search state — updates instantly for responsive feel,
  // but only flushes to the URL (and triggers re-filter) after debounce.
  const [localSearch, setLocalSearch] = useState(filters.search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep local in sync when URL changes externally (e.g. clear button)
  const prevUrlSearch = useRef(filters.search);
  if (prevUrlSearch.current !== filters.search && filters.search !== localSearch) {
    prevUrlSearch.current = filters.search;
    setLocalSearch(filters.search);
  }

  function handleSearchChange(value: string) {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters({ search: value });
      prevUrlSearch.current = value;
    }, SEARCH_DEBOUNCE_MS);
  }

  // Cleanup on unmount
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const { data: problems = [] } = useQuery<Problem[]>({
    queryKey: ["problems", sheet],
    queryFn: () =>
      fetchJson<Problem[]>(
        `/api/problems?${new URLSearchParams({ sheet: SHEET_SLUG_MAP[sheet] })}`,
        "Failed to fetch problems",
      ),
  });

  const companyOptions = useMemo(
    () =>
      Array.from(
        new Set(
          problems
            .flatMap((problem) => problem.companies)
            .map((company) => company.trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [problems],
  );
  const topicOptions = useMemo(() => getTopicOptions(problems), [problems]);

  // Reset invalid filter values when topic/company options change
  const setFiltersRef = useRef(setFilters);
  setFiltersRef.current = setFilters;
  useEffect(() => {
    const nextFilters: Partial<typeof filters> = {};
    if (filters.topic && !topicOptions.some((t) => matchesTopic(t, filters.topic))) {
      nextFilters.topic = "";
    }
    if (filters.company && !companyOptions.some((c) => c.toLowerCase() === filters.company.toLowerCase())) {
      nextFilters.company = "";
    }
    if (Object.keys(nextFilters).length > 0) {
      setFiltersRef.current(nextFilters);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyOptions, filters.company, filters.topic, topicOptions]);

  const hasFilters =
    filters.status !== "unsolved" ||
    filters.difficulty ||
    filters.topic ||
    filters.company ||
    filters.search ||
    localSearch ||
    filters.sortBy !== "sheet_order";

  const quickTabs = [
    { label: "Unsolved", key: "status" as const, value: "unsolved" },
    { label: "Solved", key: "status" as const, value: "solved" },
    { label: "+Easy", key: "difficulty" as const, value: "Easy" },
    { label: "+Medium", key: "difficulty" as const, value: "Medium" },
    { label: "+Hard", key: "difficulty" as const, value: "Hard" },
    { label: "+Revision", key: "status" as const, value: "review" },
    { label: "+Array", key: "topic" as const, value: "Array" },
    { label: "+Graph", key: "topic" as const, value: "Graph" },
    { label: "+DP", key: "topic" as const, value: "DP" },
    { label: "+Trees", key: "topic" as const, value: "Tree" },
    { label: "+Micro", key: "topic" as const, value: "Micro" },
  ];

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-3 space-y-3">
      {/* Top row: search + selects */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search problems..."
            value={localSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-7 h-7 text-xs bg-navy-900 border-white/[0.08] focus-visible:ring-primary/40 rounded-md"
          />
        </div>

        <Select value={filters.status || "all"} onValueChange={(v) => setFilters({ status: v as StatusFilter })}>
          <SelectTrigger className="h-7 w-24 text-xs bg-navy-900 border-white/[0.08] rounded-md">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="bg-navy-800 border-white/10">
            <SelectItem value="all" className="text-xs">All</SelectItem>
            <SelectItem value="unsolved" className="text-xs">Unsolved</SelectItem>
            <SelectItem value="solved" className="text-xs">Solved</SelectItem>
            <SelectItem value="review" className="text-xs">Revision</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filters.difficulty || "all"} onValueChange={(v) => setFilters({ difficulty: v === "all" ? "" : v })}>
          <SelectTrigger className="h-7 w-24 text-xs bg-navy-900 border-white/[0.08] rounded-md">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent className="bg-navy-800 border-white/10">
            <SelectItem value="all" className="text-xs">All</SelectItem>
            <SelectItem value="Easy" className="text-xs text-emerald-400">Easy</SelectItem>
            <SelectItem value="Medium" className="text-xs text-amber-400">Medium</SelectItem>
            <SelectItem value="Hard" className="text-xs text-rose-400">Hard</SelectItem>
          </SelectContent>
        </Select>

        {topicOptions.length > 0 && (
          <Select value={filters.topic || "all"} onValueChange={(v) => setFilters({ topic: v === "all" ? "" : v })}>
            <SelectTrigger className="h-7 w-28 text-xs bg-navy-900 border-white/[0.08] rounded-md">
              <SelectValue placeholder="All Topics" />
            </SelectTrigger>
            <SelectContent className="bg-navy-800 border-white/10 max-h-64">
              <SelectItem value="all" className="text-xs">All Topics</SelectItem>
              {topicOptions.map((topic) => (
                <SelectItem key={topic} value={topic} className="text-xs">{topic}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={filters.sortBy || "sheet_order"} onValueChange={(v) => setFilters({ sortBy: v as ProblemSortBy })}>
          <SelectTrigger className="h-7 w-28 text-xs bg-navy-900 border-white/[0.08] rounded-md">
            <SelectValue placeholder="Sort By" />
          </SelectTrigger>
          <SelectContent className="bg-navy-800 border-white/10">
            <SelectItem value="sheet_order" className="text-xs">Sheet Order</SelectItem>
            <SelectItem value="difficulty" className="text-xs">Difficulty</SelectItem>
            <SelectItem value="name" className="text-xs">Name</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <button
            onClick={() => {
              setLocalSearch("");
              clearFilters();
            }}
            className="h-7 px-2.5 text-xs rounded-md text-muted-foreground hover:text-danger hover:bg-danger/10 border border-white/[0.08] transition-colors flex items-center gap-1"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {/* Quick filter chips */}
      <div className="flex flex-wrap gap-1.5">
        {quickTabs.map((tab) => {
          const isActive =
            (tab.key === "status" && filters.status === tab.value) ||
            (tab.key === "difficulty" && filters.difficulty === tab.value) ||
            (tab.key === "topic" && filters.topic === tab.value);

          return (
            <button
              key={`${tab.key}-${tab.value}`}
              onClick={() => {
                if (isActive) {
                  if (tab.key === "status") setFilters({ status: "unsolved" });
                  else setFilters({ [tab.key]: "" });
                } else {
                  setFilters({ [tab.key]: tab.value });
                }
              }}
              className={cn(
                "h-6 px-2.5 text-[10px] font-medium rounded-md border transition-all",
                isActive
                  ? "bg-primary/20 border-primary/40 text-primary"
                  : "bg-navy-900/60 border-white/[0.07] text-muted-foreground hover:text-foreground hover:border-white/15"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
