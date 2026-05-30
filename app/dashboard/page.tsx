import { Suspense } from "react";
import { PracticeFocus } from "@/components/practice-focus";
import { StatsCards } from "@/components/stats-cards";
import { ProgressChart } from "@/components/progress-chart";
import { RecentActivity } from "@/components/recent-activity";
import { SheetProgress } from "@/components/sheet-progress";
import { TopicMastery } from "@/components/topic-mastery";
import { Skeleton } from "@/components/ui/skeleton";
import { HeroSection } from "@/components/hero-section";
import { ActivityHeatmap } from "@/components/activity-heatmap";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function DashboardPage() {
  await requireAuthenticatedUser();

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <HeroSection />

      <Suspense fallback={<StatsSkeleton />}>
        <StatsCards />
      </Suspense>

      <div className="grid gap-8 grid-cols-1 lg:grid-cols-3">
        {/* Left Column - Large Bento Item */}
        <div className="lg:col-span-2 space-y-8">
          <Suspense fallback={<Skeleton className="h-[400px] rounded-3xl bg-navy-800/50 border border-white/10" />}>
            <ActivityHeatmap />
          </Suspense>

          <div className="grid gap-8 grid-cols-1 sm:grid-cols-2">
            <Suspense fallback={<Skeleton className="h-80 rounded-3xl bg-navy-800/50 border border-white/10" />}>
              <ProgressChart />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-80 rounded-3xl bg-navy-800/50 border border-white/10" />}>
              <PracticeFocus />
            </Suspense>
          </div>
        </div>

        {/* Right Column - Stacked Bento Items */}
        <div className="space-y-8">
          <Suspense fallback={<Skeleton className="h-80 rounded-3xl bg-navy-800/50 border border-white/10" />}>
            <SheetProgress />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-80 rounded-3xl bg-navy-800/50 border border-white/10" />}>
            <TopicMastery />
          </Suspense>
        </div>
      </div>

      <div className="grid gap-8 grid-cols-1">
        <Suspense fallback={<Skeleton className="h-80 rounded-3xl bg-navy-800/50 border border-white/10" />}>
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
        <Skeleton key={i} className="h-32 rounded-2xl bg-navy-800/50 border border-white/10" />
      ))}
    </div>
  );
}
