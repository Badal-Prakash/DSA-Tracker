"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SheetType } from "@/lib/sheets";
import { ALL_SHEET_TYPES, getProblemSheetQueryOptions } from "@/lib/problem-queries";

export function usePrefetchProblemSheets(activeSheet: SheetType) {
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;

    const prefetchSheets = () => {
      if (cancelled) return;

      ALL_SHEET_TYPES
        .filter((sheet) => sheet !== activeSheet)
        .forEach((sheet) => {
          void queryClient.prefetchQuery(getProblemSheetQueryOptions(sheet));
        });
    };

    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(prefetchSheets);

      return () => {
        cancelled = true;
        window.cancelIdleCallback(idleId);
      };
    }

    const timeoutId = setTimeout(prefetchSheets, 250);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [activeSheet, queryClient]);
}
