"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, BookOpen, CheckCircle2, Clock } from "lucide-react";
import { Problem, Progress } from "@/types";
import Link from "next/link";

interface ProblemDetailsDrawerProps {
  problem: Problem;
  progress?: Progress;
}

export function ProblemDetailsDrawer({ problem, progress }: ProblemDetailsDrawerProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="rounded-lg border-white/10 bg-white/5 hover:bg-white/10 text-white">
          View Details
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-xl bg-navy-800 border-l-white/10 p-0 overflow-hidden flex flex-col">
        <div className="h-32 w-full bg-gradient-to-br from-primary/40 via-navy-800 to-accent/40 relative">
          <div className="absolute inset-0 bg-navy-900/60 backdrop-blur-sm" />
          <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between">
             <Badge className={cn(
               "px-3 py-1 rounded-full text-xs font-bold",
               problem.difficulty === "Easy" ? "bg-success/20 text-success border-success/30" :
               problem.difficulty === "Medium" ? "bg-warning/20 text-warning border-warning/30" :
               "bg-danger/20 text-danger border-danger/30"
             )}>
               {problem.difficulty}
             </Badge>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6 overflow-y-auto">
          <SheetHeader className="space-y-2">
            <SheetTitle className="text-2xl font-bold text-white leading-tight">
              {problem.title}
            </SheetTitle>
            <SheetDescription className="text-muted-foreground">
              Problem from {problem.sheet} sheet
            </SheetDescription>
          </SheetHeader>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-white/10 bg-white/5 space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                <BookOpen className="h-3 w-3" />
                Topic
              </div>
              <p className="text-sm font-medium">{problem.topic}</p>
            </div>
            <div className="p-4 rounded-2xl border border-white/10 bg-white/5 space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                <Clock className="h-3 w-3" />
                Status
              </div>
              <p className="text-sm font-medium">
                {progress?.solved ? (
                  <span className="text-success flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Solved
                  </span>
                ) : (
                  "Pending"
                )}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-widest opacity-50">Resources</h4>
            <div className="grid gap-3">
              <Button asChild variant="ghost" className="justify-start h-12 rounded-xl bg-white/5 hover:bg-white/10 border-white/5 text-white group">
                <Link href={problem.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
                  <ExternalLink className="h-4 w-4 text-primary group-hover:translate-x-1 transition-transform" />
                  <span>Open in LeetCode / GFG</span>
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-auto pt-6 border-t border-white/10">
            <div className="flex items-center justify-between gap-4">
               <Button variant="outline" className="flex-1 rounded-xl border-white/10 bg-white/5 hover:bg-white/10 text-white">
                 Add Notes
               </Button>
               <Button className="flex-1 rounded-xl bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                 Mark as Solved
               </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function cn(...inputs: unknown[]) {
  return inputs.filter(Boolean).join(" ");
}
