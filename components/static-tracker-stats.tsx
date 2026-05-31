"use client";

import { CheckCircle, Target, Flame, Bookmark } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StaticTrackerStatsProps {
  totalSolved: number;
  totalProblems: number;
  difficulty: {
    Easy: number;
    Medium: number;
    Hard: number;
  };
}

export function StaticTrackerStats({ totalSolved, totalProblems, difficulty }: StaticTrackerStatsProps) {
  const progressPercentage = totalProblems > 0 ? Math.round((totalSolved / totalProblems) * 100) : 0;

  const cards = [
    {
      title: "Solved",
      value: totalSolved,
      icon: CheckCircle,
      color: "text-green-600 dark:text-green-400",
      helper: `${progressPercentage}% overall`,
    },
    {
      title: "Easy",
      value: difficulty.Easy,
      icon: Target,
      color: "text-blue-600 dark:text-blue-400",
      helper: "problems solved",
    },
    {
      title: "Medium",
      value: difficulty.Medium,
      icon: Flame,
      color: "text-orange-600 dark:text-orange-400",
      helper: "problems solved",
    },
    {
      title: "Hard",
      value: difficulty.Hard,
      icon: Bookmark,
      color: "text-purple-600 dark:text-purple-400",
      helper: "problems solved",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title} className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className={`h-4 w-4 ${card.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="mt-1 text-xs text-muted-foreground">{card.helper}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
