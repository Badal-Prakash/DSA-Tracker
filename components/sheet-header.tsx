"use client";

import { motion } from "framer-motion";

interface SheetHeaderProps {
  type: string;
}

export function SheetHeader({ type }: SheetHeaderProps) {
  return (
    <div className="relative p-8 rounded-3xl border border-white/10 bg-navy-800/40 backdrop-blur-sm overflow-hidden">
      <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="text-4xl font-bold text-white tracking-tight capitalize">
            {type} <span className="text-primary">Sheet</span>
          </h1>
          <p className="mt-2 text-muted-foreground font-medium">
            Master the core concepts of {type} with curated practice problems.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
