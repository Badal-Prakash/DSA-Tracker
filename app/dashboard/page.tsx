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
    <div className="space-y-4 max-w-7xl mx-auto">
      <HeroSection />

      <Suspense fallback={<div className="grid gap-3 grid-cols-2 lg:grid-cols-6">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-[88px] rounded-lg bg-navy-800"/>)}</div>}>
        <StatsCards />
      </Suspense>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Left col */}
        <div className="lg:col-span-2 space-y-4">
          <Suspense fallback={<Skeleton className="h-48 rounded-lg bg-navy-800 border border-white/[0.06]" />}>
            <ActivityHeatmap />
          </Suspense>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            <Suspense fallback={<Skeleton className="h-56 rounded-lg bg-navy-800 border border-white/[0.06]" />}>
              <ProgressChart />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-56 rounded-lg bg-navy-800 border border-white/[0.06]" />}>
              <PracticeFocus />
            </Suspense>
          </div>
        </div>

        {/* Right col */}
        <div className="space-y-4">
          <Suspense fallback={<Skeleton className="h-64 rounded-lg bg-navy-800 border border-white/[0.06]" />}>
            <SheetProgress />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-48 rounded-lg bg-navy-800 border border-white/[0.06]" />}>
            <TopicMastery />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={<Skeleton className="h-48 rounded-lg bg-navy-800 border border-white/[0.06]" />}>
        <RecentActivity />
      </Suspense>
    </div>
  );
}
