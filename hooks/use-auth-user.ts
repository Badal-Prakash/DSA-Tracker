"use client";

import { useQuery } from "@tanstack/react-query";
import { AuthUser } from "@/types";

export const AUTH_USER_QUERY_KEY = ["auth-user"] as const;

export function useAuthUser() {
  return useQuery<AuthUser | null>({
    queryKey: AUTH_USER_QUERY_KEY,
    queryFn: async () => {
      const response = await fetch("/api/auth/me");
      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        return null;
      }

      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to fetch current user",
        );
      }

      return data as AuthUser;
    },
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}
