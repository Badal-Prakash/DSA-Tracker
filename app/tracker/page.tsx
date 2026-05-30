"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Target, Flame, Bookmark, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { QueryError } from "@/components/query-error";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface TrackerData {
  totalProblems: number;
  totalSolved: number;
  difficultyStats: {
    Easy: number;
    Medium: number;
    Hard: number;
  };
  sheets: {
    [key: string]: { total: number; solved: number };
  };
  topics: {
    [key: string]: { total: number; solved: number };
  };
  problems: Array<{
    title: string;
    link: string;
    difficulty: string;
    topic: string;
    sheet: string;
    status: string;
  }>;
}

export default function TrackerPage() {
  const { data, isLoading, isError, error } = useQuery<TrackerData>({
    queryKey: ["tracker-stats"],
    queryFn: () => fetchJson<TrackerData>("/api/tracker", "Failed to fetch tracker data"),
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 bg-white/5" />
          <Skeleton className="h-4 w-64 bg-white/5" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl bg-white/5" />)}
        </div>
        <div className="grid gap-8 xl:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl bg-white/5" />
          <Skeleton className="h-80 rounded-2xl bg-white/5" />
        </div>
      </div>
    );
  }

  if (isError) {
    return <QueryError message={error instanceof Error ? error.message : "Failed to load tracker data."} />;
  }

  if (!data) return null;

  const progressPercentage = data.totalProblems > 0 ? Math.round((data.totalSolved / data.totalProblems) * 100) : 0;

  const statsCards = [
    {
      title: "Solved",
      value: data.totalSolved,
      icon: CheckCircle,
      color: "text-success",
      helper: `${progressPercentage}% of total`,
    },
    {
      title: "Easy",
      value: data.difficultyStats.Easy,
      icon: Target,
      color: "text-primary",
      helper: "solved",
    },
    {
      title: "Medium",
      value: data.difficultyStats.Medium,
      icon: Flame,
      color: "text-warning",
      helper: "solved",
    },
    {
      title: "Hard",
      value: data.difficultyStats.Hard,
      icon: Bookmark,
      color: "text-accent",
      helper: "solved",
    },
  ];

  return (
    <div className="container mx-auto p-6 space-y-8 max-w-7xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-white">DSA Tracker</h1>
        <p className="text-muted-foreground">Comprehensive progress tracking from Excel source</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={cn(
              "relative group overflow-hidden rounded-2xl border p-5 transition-all duration-300",
              "bg-navy-800/50 backdrop-blur-sm border-white/10 hover:border-white/20"
            )}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                {card.title}
              </span>
              <div className={cn("p-2 rounded-lg bg-white/5 border border-white/10", card.color)}>
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-3xl font-bold tracking-tight text-white">{card.value}</span>
              <span className="text-xs text-muted-foreground group-hover:text-muted-foreground/80 transition-colors">
                {card.helper}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        <div className="p-6 rounded-3xl border border-white/10 bg-navy-800/40 backdrop-blur-sm space-y-6">
          <h3 className="text-lg font-bold text-white">Sheet Progress</h3>
          <div className="space-y-4">
            {Object.entries(data.sheets).map(([label, stats]) => (
              <div key={label} className="space-y-2">
                <div className="flex items-center justify-between text-sm text-white">
                  <span className="font-medium">{label}</span>
                  <span className="text-muted-foreground">{stats.solved}/{stats.total}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.solved / stats.total) * 100}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-3xl border border-white/10 bg-navy-800/40 backdrop-blur-sm space-y-6">
          <h3 className="text-lg font-bold text-white">Topic Mastery</h3>
          <div className="space-y-4">
            {Object.entries(data.topics).map(([topic, stats]) => (
              <div key={topic} className="space-y-2">
                <div className="flex items-center justify-between text-sm text-white">
                  <span className="font-medium">{topic}</span>
                  <span className="text-muted-foreground">{stats.solved}/{stats.total}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.solved / stats.total) * 100}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6 rounded-3xl border border-white/10 bg-navy-800/40 backdrop-blur-sm space-y-6">
        <h3 className="text-lg font-bold text-white">All Problems</h3>
        <div className="relative overflow-x-auto rounded-xl border border-white/10 bg-navy-900/50">
          <table className="w-full text-left border-collapse">
            <thead className="bg-white/5">
              <tr className="text-muted-foreground text-[11px] uppercase tracking-widest font-bold border-b border-white/10">
                <th className="px-6 py-4">Problem</th>
                <th className="px-6 py-4">Sheet</th>
                <th className="px-6 py-4">Topic</th>
                <th className="px-6 py-4">Difficulty</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="text-white">
              {data.problems.map((problem, index) => (
                <tr key={index} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4 text-sm font-medium">{problem.title}</td>
                  <td className="px-6 py-4 text-xs text-muted-foreground">{problem.sheet}</td>
                  <td className="px-6 py-4 text-xs text-muted-foreground">{problem.topic}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase",
                      problem.difficulty === 'Easy' ? 'bg-success/10 text-success border-success/20' :
                      problem.difficulty === 'Medium' ? 'bg-warning/10 text-warning border-warning/20' :
                      'bg-danger/10 text-danger border-danger/20'
                    )}>
                      {problem.difficulty}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full border",
                      problem.status === 'Solved' ? 'bg-success/10 text-success border-success/20' : 'bg-white/5 text-muted-foreground border-white/10'
                    )}>
                      {problem.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {problem.link && (
                      <a href={problem.link} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
