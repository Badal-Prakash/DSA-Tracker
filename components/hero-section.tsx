"use client";

import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useAuthUser } from "@/hooks/use-auth-user";
import { Plus, PlayCircle } from "lucide-react";
import Link from "next/link";

export function HeroSection() {
  const { data: user, isLoading } = useAuthUser();

  if (isLoading) {
    return (
      <div className="relative h-64 w-full rounded-3xl bg-navy-800/50 border border-white/10 animate-pulse" />
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-navy-800/40 p-8 sm:p-12 backdrop-blur-sm">
      <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl animate-pulse" />
      <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent/20 blur-3xl animate-pulse delay-700" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-white">
              Good Evening, <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                {user?.name || "Champion"}
              </span> 👋
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-lg text-muted-foreground font-medium"
          >
            Keep pushing. You&apos;re <span className="text-success">78% ahead</span> of your previous month.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-wrap gap-3"
          >
            <Button asChild className="rounded-xl px-6 py-6 h-auto bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95">
              <Link href="/tracker">
                <Plus className="mr-2 h-5 w-5" />
                Solve Problem
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl px-6 py-6 h-auto bg-white/5 border-white/10 hover:bg-white/10 text-white transition-all hover:scale-105 active:scale-95">
              <Link href="/revision">
                <PlayCircle className="mr-2 h-5 w-5" />
                Start Revision
              </Link>
            </Button>
          </motion.div>
        </div>

        <div className="relative hidden lg:block">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 blur-2xl rounded-full" />
          <div className="relative h-40 w-40 rounded-full border-4 border-white/10 flex items-center justify-center bg-navy-900/50 backdrop-blur-xl shadow-2xl shadow-primary/10">
             <span className="text-4xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
               78%
             </span>
          </div>
        </div>
      </div>
    </div>
  );
}
