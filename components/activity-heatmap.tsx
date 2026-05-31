"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client-fetch";
import { useAuthUser } from "@/hooks/use-auth-user";

interface DayData {
  date: string;
  count: number;
}

export function ActivityHeatmap() {
  const { data: user } = useAuthUser();

  const { data: solvedData = [] } = useQuery<DayData[]>({
    queryKey: ["user-activity-heatmap"],
    queryFn: () => fetchJson<DayData[]>("/api/stats/heatmap", "Failed to fetch heatmap data"),
    enabled: Boolean(user?.id),
  });

  const { days, months } = useMemo(() => {
    const result: { date: string; count: number; dayOfWeek: number }[] = [];
    const monthLabels: { label: string; col: number }[] = [];
    const today = new Date();
    let lastMonth = -1;

    for (let i = 364; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const count = solvedData.find((d) => d.date === dateStr)?.count || 0;
      const col = Math.floor((364 - i) / 7);
      const month = date.getMonth();
      if (month !== lastMonth) {
        monthLabels.push({
          label: date.toLocaleString("default", { month: "short" }),
          col,
        });
        lastMonth = month;
      }
      result.push({ date: dateStr, count, dayOfWeek: date.getDay() });
    }

    return { days: result, months: monthLabels };
  }, [solvedData]);

  const getColor = (count: number) => {
    if (count === 0) return "bg-navy-900 border border-white/[0.04]";
    if (count < 2) return "bg-blue-500/25 border border-blue-500/30";
    if (count < 4) return "bg-blue-500/55 border border-blue-500/50";
    return "bg-blue-500 border border-blue-400/60 shadow-[0_0_6px_rgba(59,130,246,0.35)]";
  };

  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const totalSolved = solvedData.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="rounded-lg border border-white/[0.06] bg-navy-800 p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Problem Solving Activity</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">{totalSolved} submissions in the last year</p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-0.5">
            <div className="w-2.5 h-2.5 rounded-sm bg-navy-900 border border-white/[0.04]" />
            <div className="w-2.5 h-2.5 rounded-sm bg-blue-500/25 border border-blue-500/30" />
            <div className="w-2.5 h-2.5 rounded-sm bg-blue-500/55 border border-blue-500/50" />
            <div className="w-2.5 h-2.5 rounded-sm bg-blue-500 border border-blue-400/60" />
          </div>
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Month labels */}
          <div className="flex mb-1 pl-7">
            {months.slice(0, 13).map((m, i) => (
              <div
                key={i}
                className="text-[9px] text-muted-foreground/60 font-mono"
                style={{ width: `${(365 / 52) * 2.5}%`, minWidth: 32 }}
              >
                {m.label}
              </div>
            ))}
          </div>

          <div className="flex gap-0.5">
            {/* Day labels */}
            <div className="flex flex-col gap-0.5 mr-1">
              {dayLabels.map((d, i) => (
                <div key={d} className="h-2.5 text-[9px] text-muted-foreground/50 font-mono leading-none flex items-center">
                  {i % 2 === 1 ? d.slice(0, 3) : ""}
                </div>
              ))}
            </div>

            {/* Grid */}
            <div className="grid grid-flow-col grid-rows-7 gap-0.5">
              {days.map((day) => (
                <div
                  key={day.date}
                  className={cn("w-2.5 h-2.5 rounded-[2px] cursor-pointer transition-all hover:ring-1 hover:ring-white/40", getColor(day.count))}
                  title={`${day.date}: ${day.count} solved`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
