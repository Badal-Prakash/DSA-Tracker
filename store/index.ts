import { create } from "zustand";

interface AppState {
  filters: {
    difficulty: string;
    topic: string;
    company: string;
    search: string;
  };
  setFilters: (filters: Partial<AppState["filters"]>) => void;
}

export const useAppStore = create<AppState>((set) => ({
  filters: {
    difficulty: "",
    topic: "",
    company: "",
    search: "",
  },
  setFilters: (newFilters) =>
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    })),
}));
