import { Suspense } from "react";
import { PracticeFocus } from "@/components/practice-focus";
import { StatsCards } from "@/components/stats-cards";
import { ProgressChart } from "@/components/progress-chart";
import { RecentActivity } from "@/components/recent-activity";
import { SheetProgress } from "@/components/sheet-progress";
import { TopicMastery } from "@/components/topic-mastery";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function DashboardPage() {
  await requireAuthenticatedUser();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Track your DSA practice progress</p>
      </div>

      <Suspense fallback={<StatsSkeleton />}>
        <StatsCards />
      </Suspense>

      <div className="grid gap-8 xl:grid-cols-2">
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <ProgressChart />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <PracticeFocus />
        </Suspense>
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <SheetProgress />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <TopicMastery />
        </Suspense>
      </div>

      <div className="grid gap-8 xl:grid-cols-1">
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <RecentActivity />
        </Suspense>
      </div>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-32 rounded-2xl" />
      ))}
    </div>
  );
}
