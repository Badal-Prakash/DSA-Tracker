"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StaticTrackerSheetsProps {
  sheets: {
    [key: string]: {
      total: number;
      solved: number;
    };
  };
}

export function StaticTrackerSheets({ sheets }: StaticTrackerSheetsProps) {
  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Sheet Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.entries(sheets).map(([label, data]) => {
          const completionPercentage = data.total > 0 ? Math.round((data.solved / data.total) * 100) : 0;
          return (
            <div
              key={label}
              className="rounded-2xl border border-border bg-muted/20 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div
                >
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">
                    {data.solved}/{data.total} solved
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {completionPercentage}%
                </span>
              </div>
              <div className="mt-3 h-2.5 rounded-full bg-secondary">
                <div
                  className="h-2.5 rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
