import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { ProblemSortBy, StatusFilter } from "@/types";
import { useEffect, useMemo } from "react";
import { useAppStore } from "@/store";

type FiltersState = {
  status: StatusFilter;
  difficulty: string;
  topic: string;
  company: string;
  search: string;
  sortBy: ProblemSortBy;
};

const DEFAULT_FILTERS: FiltersState = {
  status: "unsolved",
  difficulty: "",
  topic: "",
  company: "",
  search: "",
  sortBy: "sheet_order",
};

let pendingUrl = "";

function buildFilters(searchParams: URLSearchParams): FiltersState {
  return {
    status: (searchParams.get("status") as StatusFilter) || DEFAULT_FILTERS.status,
    difficulty: searchParams.get("difficulty") || DEFAULT_FILTERS.difficulty,
    topic: searchParams.get("topic") || DEFAULT_FILTERS.topic,
    company: searchParams.get("company") || DEFAULT_FILTERS.company,
    search: searchParams.get("search") || DEFAULT_FILTERS.search,
    sortBy: (searchParams.get("sortBy") as ProblemSortBy) || DEFAULT_FILTERS.sortBy,
  };
}

function buildUrl(pathname: string, filters: FiltersState) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== DEFAULT_FILTERS[key as keyof FiltersState]) {
      params.set(key, value);
    }
  });

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function useUrlFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useAppStore((state) => state.filters);
  const updateFilters = useAppStore((state) => state.setFilters);

  const urlFilters = useMemo(
    () => buildFilters(searchParams),
    [searchParams],
  );

  useEffect(() => {
    const currentUrl = buildUrl(pathname, urlFilters);

    if (pendingUrl) {
      if (currentUrl === pendingUrl) {
        pendingUrl = "";
      } else {
        return;
      }
    }

    updateFilters(urlFilters);
  }, [pathname, updateFilters, urlFilters]);

  const setFilters = (newFilters: Partial<typeof filters>) => {
    const nextFilters = { ...filters, ...newFilters };
    const nextUrl = buildUrl(pathname, nextFilters);

    pendingUrl = nextUrl;
    updateFilters(newFilters);
    router.replace(nextUrl, { scroll: false });
  };

  const clearFilters = () => {
    pendingUrl = pathname;
    updateFilters(DEFAULT_FILTERS);
    router.replace(pathname, { scroll: false });
  };

  return { filters, setFilters, clearFilters };
}
