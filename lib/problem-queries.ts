import { fetchJson } from "@/lib/client-fetch";
import { SHEET_SLUG_MAP, SheetType } from "@/lib/sheets";
import { Problem } from "@/types";

export const PROBLEM_SHEET_STALE_TIME = Infinity;
export const PROBLEM_SHEET_GC_TIME = 1000 * 60 * 60 * 2;

export const ALL_SHEET_TYPES = Object.keys(SHEET_SLUG_MAP) as SheetType[];
export const PROBLEM_QUERIES_KEY = ["problems"] as const;
export const ALL_PROBLEMS_QUERY_KEY = ["problems-all"] as const;

export function getProblemSheetQueryKey(sheet: SheetType) {
  return ["problems", sheet] as const;
}

export function fetchProblemSheet(sheet: SheetType) {
  return fetchJson<Problem[]>(
    `/api/problems?${new URLSearchParams({ sheet: SHEET_SLUG_MAP[sheet] })}`,
    "Failed to fetch problems",
  );
}

export function getProblemSheetQueryOptions(sheet: SheetType) {
  return {
    queryKey: getProblemSheetQueryKey(sheet),
    queryFn: () => fetchProblemSheet(sheet),
    staleTime: PROBLEM_SHEET_STALE_TIME,
    gcTime: PROBLEM_SHEET_GC_TIME,
  };
}
