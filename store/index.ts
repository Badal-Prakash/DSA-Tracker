import { ProblemSortBy, StatusFilter } from "@/types";
import { create } from "zustand";

interface AppState {
  filters: {
    status: StatusFilter;
    difficulty: string;
    topic: string;
    company: string;
    search: string;
    sortBy: ProblemSortBy;
  };
  setFilters: (filters: Partial<AppState["filters"]>) => void;
}

export const useAppStore = create<AppState>((set) => ({
  filters: {
    status: "unsolved",
    difficulty: "",
    topic: "",
    company: "",
    search: "",
    sortBy: "sheet_order",
  },
  setFilters: (newFilters) =>
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    })),
}));
