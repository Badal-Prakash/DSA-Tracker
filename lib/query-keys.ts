export const getProgressQueryKey = (userId?: string | null) =>
  ["progress", userId ?? null] as const;

export const getStatsQueryKey = (userId?: string | null) =>
  ["stats", userId ?? null] as const;
