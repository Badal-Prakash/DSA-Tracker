"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { fetchJson } from "@/lib/client-fetch";
import { getTopicOptions, matchesTopic } from "@/lib/problem-filters";
import { Problem } from "@/types";
import { Search, X, Filter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useUrlFilters } from "@/hooks/use-url-filters";

interface FiltersProps {
  sheet: SheetType;
}

export function Filters({ sheet }: FiltersProps) {
  const { filters, setFilters, clearFilters } = useUrlFilters();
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

  useEffect(() => {
    const nextFilters: Partial<typeof filters> = {};
    if (filters.topic && !topicOptions.some((topic) => matchesTopic(topic, filters.topic))) {
      nextFilters.topic = "";
    }
    if (filters.company && !companyOptions.some((company) => company.toLowerCase() === filters.company.toLowerCase())) {
      nextFilters.company = "";
    }
    if (Object.keys(nextFilters).length > 0) {
      setFilters(nextFilters);
    }
  }, [companyOptions, filters.company, filters.topic, setFilters, topicOptions]);

  const activeFilters = useMemo(() => {
    const items: { label: string; key: keyof typeof filters; value: string }[] = [];
    if (filters.difficulty) items.push({ label: filters.difficulty, key: "difficulty", value: filters.difficulty });
    if (filters.topic) items.push({ label: filters.topic, key: "topic", value: filters.topic });
    if (filters.company) items.push({ label: filters.company, key: "company", value: filters.company });
    if (filters.status !== "unsolved") items.push({ label: filters.status, key: "status", value: filters.status });
    return items;
  }, [filters]);

  const quickFilters = [
    { label: "Unsolved", key: "status", value: "unsolved" },
    { label: "Solved", key: "status", value: "solved" },
    { label: "Easy", key: "difficulty", value: "Easy" },
    { label: "Medium", key: "difficulty", value: "Medium" },
    { label: "Hard", key: "difficulty", value: "Hard" },
    { label: "Revision", key: "status", value: "review" },
    { label: "Array", key: "topic", value: "Array" },
    { label: "Graph", key: "topic", value: "Graph" },
    { label: "DP", key: "topic", value: "DP" },
    { label: "Trees", key: "topic", value: "Tree" },
  ];

  const hasFilters =
    filters.status !== "unsolved" ||
    filters.difficulty ||
    filters.topic ||
    filters.company ||
    filters.search ||
    filters.sortBy !== "sheet_order";

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-24 z-30 p-4 rounded-3xl border border-white/10 bg-navy-800/60 backdrop-blur-xl shadow-2xl shadow-black/50 space-y-6"
    >
      {/* Search and Main Dropdowns */}
      <div className="flex flex-col lg:flex-row gap-4 items-center">
        <div className="relative w-full lg:w-80 group">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            placeholder="Search problems, topics, sheets..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="pl-9 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-xl h-11 transition-all placeholder:text-muted-foreground/50"
          />
          {filters.search && (
            <button
              onClick={() => setFilters({ search: "" })}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10 text-muted-foreground transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2 w-full lg:w-auto items-center justify-center lg:justify-start">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 mr-2">
             <Filter className="h-3 w-3 text-muted-foreground" />
             <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Filters</span>
          </div>

          <Select
            value={filters.status}
            onValueChange={(value) => setFilters({ status: value as typeof filters.status })}
          >
            <SelectTrigger className="w-full sm:w-40 h-11 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-navy-800 border-white/10 text-white">
              <SelectItem value="unsolved">Unsolved</SelectItem>
              <SelectItem value="not_started">Not Started</SelectItem>
              <SelectItem value="attempted">Attempted</SelectItem>
              <SelectItem value="solved">Solved</SelectItem>
              <SelectItem value="bookmarked">Bookmarked</SelectItem>
              <SelectItem value="noted">Has Notes</SelectItem>
              <SelectItem value="review">Review Due</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.difficulty || "all"}
            onValueChange={(value) => setFilters({ difficulty: value === "all" ? "" : value })}
          >
            <SelectTrigger className="w-full sm:w-40 h-11 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent className="bg-navy-800 border-white/10 text-white">
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="Easy">Easy</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Hard">Hard</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.topic || "all"}
            onValueChange={(value) => setFilters({ topic: value === "all" ? "" : value })}
          >
            <SelectTrigger className="w-full sm:w-48 h-11 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20">
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent className="bg-navy-800 border-white/10 text-white">
              <SelectItem value="all">All Topics</SelectItem>
              {topicOptions.map((topic) => (
                <SelectItem key={topic} value={topic}>{topic}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.sortBy}
            onValueChange={(value) => setFilters({ sortBy: value as typeof filters.sortBy })}
          >
            <SelectTrigger className="w-full sm:w-44 h-11 rounded-xl bg-white/5 border-white/10 focus:ring-primary/20">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent className="bg-navy-800 border-white/10 text-white">
              <SelectItem value="sheet_order">Sheet Order</SelectItem>
              <SelectItem value="updated_desc">Recently Updated</SelectItem>
              <SelectItem value="difficulty">Difficulty</SelectItem>
              <SelectItem value="title">Title</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="shrink-0 h-11 rounded-xl bg-white/5 hover:bg-danger/20 hover:text-danger border-white/10 transition-all"
            >
              <X className="h-4 w-4 mr-2" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {/* Quick Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {quickFilters.map((q) => {
            const isActive = filters[q.key as keyof typeof filters] === q.value;
            return (
              <button
                key={q.label}
                onClick={() => setFilters({ [q.key]: q.value })}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium transition-all border whitespace-nowrap",
                  isActive
                    ? "bg-primary text-white border-primary shadow-lg shadow-primary/20"
                    : "bg-white/5 text-muted-foreground border-white/10 hover:border-white/30 hover:text-white"
                )}
              >
                {q.label}
              </button>
            );
          })}
        </div>

        {/* Active Filter Chips */}
        <div className="flex flex-wrap gap-2">
          <AnimatePresence>
            {activeFilters.map((filter) => (
              <motion.div
                key={filter.key}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold uppercase tracking-wide"
              >
                {filter.label}
                <button
                  onClick={() => setFilters({ [filter.key]: "" })}
                  className="ml-1 hover:text-white transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
