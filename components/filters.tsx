"use client";

import { useQuery } from "@tanstack/react-query";
import { useAppStore } from "@/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { fetchJson } from "@/lib/client-fetch";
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

  const companyOptions = Array.from(
    new Set(problems.flatMap((problem) => problem.companies).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const clearFilters = () => {
    setFilters({
      difficulty: "",
      topic: "",
      company: "",
      search: "",
    });
  };

  const hasFilters = filters.difficulty || filters.topic || filters.company || filters.search;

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
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Topic" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Topics</SelectItem>
            <SelectItem value="Array">Array</SelectItem>
            <SelectItem value="String">String</SelectItem>
            <SelectItem value="Linked List">Linked List</SelectItem>
            <SelectItem value="Tree">Tree</SelectItem>
            <SelectItem value="Graph">Graph</SelectItem>
            <SelectItem value="Dynamic Programming">DP</SelectItem>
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
