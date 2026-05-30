"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Target, Flame, Bookmark } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { QueryError } from "@/components/query-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function StatsCards() {
  const {
    data: user,
    isLoading: authLoading,
    isError: authError,
    error: authErrorMessage,
  } = useAuthUser();
  const { data: stats, isLoading, isError, error } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  if (authLoading || isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl bg-white/5 border border-white/10" />
        ))}
      </div>
    );
  }

  if (authError) {
    return (
      <QueryError
        message={
          authErrorMessage instanceof Error
            ? authErrorMessage.message
            : "Failed to verify your session."
        }
      />
    );
  }

  if (!user) return null;

  if (isError) {
    return (
      <QueryError
        message={error instanceof Error ? error.message : "Failed to load stats."}
      />
    );
  }

  const cards = [
    {
      title: "Problems Solved",
      value: stats?.totalSolved || 0,
      icon: CheckCircle,
      color: "text-success",
      glow: "shadow-success/20",
      border: "border-success/20",
      helper: `${Math.round(stats?.progressPercentage || 0)}% overall`,
    },
    {
      title: "Attempted",
      value: stats?.attempted || 0,
      icon: Target,
      color: "text-primary",
      glow: "shadow-primary/20",
      border: "border-primary/20",
      helper: `${stats?.notesCount || 0} with notes`,
    },
    {
      title: "Review Due",
      value: stats?.dueReviews || 0,
      icon: Flame,
      color: "text-warning",
      glow: "shadow-warning/20",
      border: "border-warning/20",
      helper: `${stats?.bookmarked || 0} bookmarked`,
    },
    {
      title: "Current Streak",
      value: stats?.streak || 0,
      icon: Bookmark,
      color: "text-accent",
      glow: "shadow-accent/20",
      border: "border-accent/20",
      helper: `${stats?.solvedToday || 0} solved today`,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, i) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
          className={cn(
            "relative group overflow-hidden rounded-2xl border p-5 transition-all duration-300",
            "bg-navy-800/50 backdrop-blur-sm border-white/10 hover:border-white/20",
            card.border
          )}
        >
          <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-current opacity-5 blur-3xl group-hover:opacity-10 transition-opacity" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              {card.title}
            </span>
            <div className={cn("p-2 rounded-lg bg-white/5 border border-white/10", card.color)}>
              <card.icon className="h-4 w-4" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold tracking-tight">
              {card.value}
            </span>
            <span className="text-xs text-muted-foreground group-hover:text-muted-foreground/80 transition-colors">
              {card.helper}
            </span>
          </div>
          <div className={cn(
            "absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-current to-transparent opacity-0 group-hover:opacity-20 transition-opacity",
            card.color
          )} />
        </motion.div>
      ))}
    </div>
  );
}
