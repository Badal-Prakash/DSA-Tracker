"use client";

import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/lib/client-fetch";
import { getStatsQueryKey } from "@/lib/query-keys";
import { Stats } from "@/types";
import { Plus, RotateCcw } from "lucide-react";
import Link from "next/link";

export function HeroSection() {
  const { data: user, isLoading: authLoading } = useAuthUser();

  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: getStatsQueryKey(user?.id),
    queryFn: () => fetchJson<Stats>("/api/stats", "Failed to fetch stats"),
    enabled: Boolean(user?.id),
  });

  if (authLoading || statsLoading) {
    return <div className="h-[140px] w-full rounded-xl bg-navy-800 border border-white/[0.06] animate-pulse" />;
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  const progressPct = Math.round(stats?.progressPercentage ?? 0);
  const totalSolved = stats?.totalSolved ?? 0;
  const totalProblems = stats?.totalProblems ?? 0;
  const streak = stats?.streak ?? 0;

  // Build a motivational message from real data
  const motivationalMsg = (() => {
    if (totalSolved === 0) return "Start your journey — solve your first problem today!";
    if (progressPct >= 80) return `Incredible work! You're ${progressPct}% through the curriculum.`;
    if (streak >= 7) return `${streak}-day streak! Keep the momentum going 🔥`;
    if (progressPct >= 50) return `Halfway there! ${totalProblems - totalSolved} problems left to conquer.`;
    return `You've solved ${totalSolved} problems — keep grinding!`;
  })();

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-br from-navy-800 via-[#131a2e] to-navy-900 p-6">
      {/* BG glows */}
      <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 right-32 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between gap-6">
        <div className="space-y-2">
          <motion.h1
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="text-2xl sm:text-3xl font-bold tracking-tight text-white"
          >
            {greeting},{" "}
            <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
              {user?.name || "Champion"}
            </span>{" "}
            👋
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="text-sm text-muted-foreground"
          >
            {motivationalMsg}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="flex gap-2 pt-1"
          >
            <Button asChild size="sm" className="h-8 text-xs rounded-lg bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
              <Link href="/sheet/a2z">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Solve Problem
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-8 text-xs rounded-lg bg-white/5 border-white/10 hover:bg-white/10 text-white">
              <Link href="/revision">
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Start Revision
              </Link>
            </Button>
          </motion.div>
        </div>

        {/* Real completion stat */}
        <div className="hidden md:flex items-center justify-center shrink-0">
          <div className="relative h-24 w-36">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 blur-2xl" />
            <div className="relative h-full w-full rounded-xl border border-white/10 bg-navy-800/60 backdrop-blur flex items-center justify-center">
              <div className="text-center">
                <div className="text-3xl font-black bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                  {progressPct}%
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">completion</div>
                <div className="text-[10px] text-white/40 font-mono mt-0.5">
                  {totalSolved}/{totalProblems}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
