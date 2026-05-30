import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { ProblemSortBy, StatusFilter } from "@/types";
import { useMemo } from "react";

export function useUrlFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo(() => ({
    status: (searchParams.get("status") as StatusFilter) || "unsolved",
    difficulty: searchParams.get("difficulty") || "",
    topic: searchParams.get("topic") || "",
    company: searchParams.get("company") || "",
    search: searchParams.get("search") || "",
    sortBy: (searchParams.get("sortBy") as ProblemSortBy) || "sheet_order",
  }), [searchParams]);

  const setFilters = (newFilters: Partial<typeof filters>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(newFilters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const clearFilters = () => {
    router.push(pathname, { scroll: false });
  };

  return { filters, setFilters, clearFilters };
}
