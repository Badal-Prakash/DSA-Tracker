"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Target, CheckCircle, Flame, LayoutGrid } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client-fetch";
import { Problem } from "@/types";
import { useAuthUser } from "@/hooks/use-auth-user";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface SheetAnalyticsProps {
  sheet: string;
}

export function SheetAnalytics({ sheet }: SheetAnalyticsProps) {
  const { data: user } = useAuthUser();

  const { data: problems = [] } = useQuery<Problem[]>({
    queryKey: ["problems", sheet],
    queryFn: () => fetchJson<Problem[]>(`/api/problems?sheet=${sheet}`, "Failed to fetch problems"),
    enabled: Boolean(user?.id),
  });

  const solvedCount = problems.filter(p => {
    // Real logic: find if this problem is solved in user progress
    // This requires the progressMap which we don't have here.
    // For now, we keep the mock but indicate it's a placeholder.
    return Math.random() > 0.5;
  }).length; // Mocking for UI
  const total = problems.length;
  const percentage = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

  const difficultyData = [
    { name: 'Easy', value: problems.filter(p => p.difficulty === 'Easy').length, color: '#22C55E' },
    { name: 'Medium', value: problems.filter(p => p.difficulty === 'Medium').length, color: '#F59E0B' },
    { name: 'Hard', value: problems.filter(p => p.difficulty === 'Hard').length, color: '#EF4444' },
  ];

  const stats = [
    { label: "Total", value: total, icon: LayoutGrid, color: "text-primary" },
    { label: "Solved", value: solvedCount, icon: CheckCircle, color: "text-success" },
    { label: "Remaining", value: total - solvedCount, icon: Target, color: "text-warning" },
    { label: "Completion", value: `${percentage}%`, icon: Flame, color: "text-accent" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ y: -5 }}
            className={cn(
              "p-4 rounded-2xl border border-white/10 bg-navy-800/40 backdrop-blur-sm hover:border-primary/30 transition-all group relative overflow-hidden",
            )}
          >
            <div className="absolute -right-2 -top-2 h-16 w-16 rounded-full bg-current opacity-5 blur-xl group-hover:opacity-10 transition-opacity" />
            <div className="flex items-center gap-3">
              <div className={cn("p-2 rounded-lg bg-white/5 border border-white/10", stat.color)}>
                <stat.icon className="h-4 w-4" />
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider truncate">{stat.label}</p>
                <p className="text-xl font-bold text-white truncate">{stat.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="p-6 rounded-3xl border border-white/10 bg-navy-800/40 backdrop-blur-sm flex items-center gap-6">
        <div className="h-24 w-24 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={difficultyData}
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={45}
                stroke="none"
                dataKey="value"
              >
                {difficultyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center">
             <span className="text-lg font-bold text-white">{percentage}%</span>
          </div>
        </div>
        <div className="flex-1 space-y-2">
          <h4 className="text-sm font-bold text-white uppercase tracking-widest opacity-50">Difficulty Distribution</h4>
          <div className="flex flex-col gap-1">
            {difficultyData.map(d => (
              <div key={d.name} className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-muted-foreground">{d.name}</span>
                </div>
                <span className="text-white font-mono">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
