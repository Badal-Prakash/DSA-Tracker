"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StaticTrackerTopicsProps {
  topics: {
    topic: string;
    total: number;
    solved: number;
  }[];
}

export function StaticTrackerTopics({ topics }: StaticTrackerTopicsProps) {
  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle>Topic Mastery</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {topics.map((topic) => {
          const completionPercentage = topic.total > 0 ? Math.round((topic.solved / topic.total) * 100) : 0;
          return (
            <div
              key={topic.topic}
              className="rounded-2xl border border-border bg-muted/20 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{topic.topic}</p>
                  <p className="text-xs text-muted-foreground">
                    {topic.solved}/{topic.total} solved
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {completionPercentage}%
                </span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
