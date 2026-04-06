"use client";

import { AlertTriangle } from "lucide-react";

interface QueryErrorProps {
  message?: string;
}

export function QueryError({
  message = "Something went wrong while loading this section.",
}: QueryErrorProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-10 text-center">
      <div className="rounded-full bg-destructive/10 p-3 text-destructive">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
