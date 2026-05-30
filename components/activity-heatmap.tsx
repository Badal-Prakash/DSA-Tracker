"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client-fetch";
import { useAuthUser } from "@/hooks/use-auth-user";

interface DayData {
  date: string;
  count: number;
}

interface ActivityHeatmapProps {
  data?: DayData[];
}

export function ActivityHeatmap({ data: providedData = [] }: ActivityHeatmapProps) {
  const { data: user } = useAuthUser();

  const { data: solvedData = [] } = useQuery<DayData[]>({
    queryKey: ["user-activity-heatmap"],
    queryFn: () => fetchJson<DayData[]>("/api/stats/heatmap", "Failed to fetch heatmap data"),
    enabled: Boolean(user?.id),
  });

  const days = useMemo(() => {
    const result = [];
    const today = new Date();
    for (let i = 364; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = solvedData.find(d => d.date === dateStr)?.count || 0;
      result.push({ date: dateStr, count });
    }
    return result;
  }, [solvedData]);

  const getColor = (count: number) => {
    if (count === 0) return "bg-navy-900/50 border-white/5";
    if (count < 2) return "bg-primary/20 border-primary/30";
    if (count < 4) return "bg-primary/50 border-primary/50";
    return "bg-primary border-primary/80 shadow-[0_0_10px_rgba(59,130,246,0.4)]";
  };

  return (
    <div className="p-6 rounded-3xl border border-white/10 bg-navy-800/40 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-white">Solving Activity</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-navy-900/50 border border-white/5" />
            <div className="w-3 h-3 rounded-sm bg-primary/20 border border-primary/30" />
            <div className="w-3 h-3 rounded-sm bg-primary/50 border border-primary/50" />
            <div className="w-3 h-3 rounded-sm bg-primary border border-primary/80" />
          </div>
          <span>More</span>
        </div>
      </div>

      <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-2">
        {days.map((day, i) => (
          <motion.div
            key={day.date}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: (i % 52) * 0.01 }}
            className={cn(
              "w-3 h-3 rounded-sm transition-all duration-200 cursor-pointer hover:ring-2 hover:ring-white/50",
              getColor(day.count)
            )}
            title={`Solved ${day.count} problems on ${day.date}`}
          />
        ))}
      </div>
    </div>
  );
}
