"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAppStore } from "@/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { fetchJson } from "@/lib/client-fetch";
import { getTopicOptions, matchesTopic } from "@/lib/problem-filters";
import { Problem } from "@/types";
import { Search, X } from "lucide-react";

interface FiltersProps {
  sheet: SheetType;
}

export function Filters({ sheet }: FiltersProps) {
  const { filters, setFilters } = useAppStore();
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

    if (
      filters.topic &&
      !topicOptions.some((topic) => matchesTopic(topic, filters.topic))
    ) {
      nextFilters.topic = "";
    }

    if (
      filters.company &&
      !companyOptions.some(
        (company) => company.toLowerCase() === filters.company.toLowerCase(),
      )
    ) {
      nextFilters.company = "";
    }

    if (Object.keys(nextFilters).length > 0) {
      setFilters(nextFilters);
    }
  }, [companyOptions, filters.company, filters.topic, setFilters, topicOptions]);

  const clearFilters = () => {
    setFilters({
      status: "unsolved",
      difficulty: "",
      topic: "",
      company: "",
      search: "",
      sortBy: "sheet_order",
    });
  };

  const hasFilters =
    filters.status !== "unsolved" ||
    filters.difficulty ||
    filters.topic ||
    filters.company ||
    filters.search ||
    filters.sortBy !== "sheet_order";

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search problems..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="pl-9"
          />
        </div>

        <Select
          value={filters.status}
          onValueChange={(value) =>
            setFilters({
              status: value as typeof filters.status,
            })
          }
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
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
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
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
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Topic" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Topics</SelectItem>
            {topicOptions.map((topic) => (
              <SelectItem key={topic} value={topic}>
                {topic}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.sortBy}
          onValueChange={(value) =>
            setFilters({
              sortBy: value as typeof filters.sortBy,
            })
          }
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sheet_order">Sheet Order</SelectItem>
            <SelectItem value="updated_desc">Recently Updated</SelectItem>
            <SelectItem value="difficulty">Difficulty</SelectItem>
            <SelectItem value="title">Title</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.company || "all"}
          onValueChange={(value) => setFilters({ company: value === "all" ? "" : value })}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Company" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Companies</SelectItem>
            {companyOptions.map((company) => (
              <SelectItem key={company} value={company}>
                {company}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="outline" onClick={clearFilters} className="shrink-0">
            <X className="h-4 w-4 mr-2" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
