import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import connectDatabase from "@/lib/db";
import { ensureProgressIndexes } from "@/lib/progress";
import {
  deriveProgressStatus,
  getActivityByDay,
  getSheetBreakdown,
  getSolvedToday,
  getTopicBreakdown,
  isReviewDue,
} from "@/lib/progress-insights";
import { Problem } from "@/models/Problem";
import { Progress } from "@/models/Progress";
import { User } from "@/models/User";
import { type Problem as ProblemRecord, type Progress as ProgressRecord } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();
    await ensureProgressIndexes();

    const [problems, progressEntries, userDoc] = await Promise.all([
      Problem.find().lean<ProblemRecord[]>(),
      Progress.find({ userId: user.id }).lean<ProgressRecord[]>(),
      User.findById(user.id).select("dailyGoal").lean<{ dailyGoal?: number } | null>(),
    ]);

    const dailySolvedTarget = userDoc?.dailyGoal ?? 3;

    const totalProblems = problems.length;
    const solvedProgress = progressEntries.filter((e) => e.solved).length;
    const attemptedProgress = progressEntries.filter(
      (e) => deriveProgressStatus(e) === "attempted"
    ).length;
    const bookmarkedProgress = progressEntries.filter((e) => e.bookmarked).length;
    const notesCount = progressEntries.filter((e) => e.notes?.trim().length > 0).length;
    const dueReviews = progressEntries.filter((e) => isReviewDue(e)).length;
    const streak = calculateStreak(progressEntries.filter((e) => e.solved).map((e) => e.updatedAt));
    const solvedToday = getSolvedToday(progressEntries);
    const progressPercentage = totalProblems > 0 ? (solvedProgress / totalProblems) * 100 : 0;

    // Difficulty breakdown — count solved per difficulty
    const solvedIds = new Set(progressEntries.filter((e) => e.solved).map((e) => e.problemId?.toString()));
    const easyCount = problems.filter((p) => p.difficulty === "Easy" && solvedIds.has(p._id?.toString())).length;
    const mediumCount = problems.filter((p) => p.difficulty === "Medium" && solvedIds.has(p._id?.toString())).length;
    const hardCount = problems.filter((p) => p.difficulty === "Hard" && solvedIds.has(p._id?.toString())).length;

    // Goal stats using user's actual daily target
    const remaining = Math.max(0, dailySolvedTarget - solvedToday);

    return NextResponse.json({
      totalSolved: solvedProgress,
      totalProblems,
      progressPercentage,
      streak,
      bookmarked: bookmarkedProgress,
      attempted: attemptedProgress,
      dueReviews,
      notesCount,
      solvedToday,
      easyCount,
      mediumCount,
      hardCount,
      goal: {
        dailySolvedTarget,
        solvedToday,
        remaining,
        completionPercentage:
          dailySolvedTarget > 0
            ? Math.min(100, (solvedToday / dailySolvedTarget) * 100)
            : 0,
      },
      activity: getActivityByDay(progressEntries),
      sheetBreakdown: getSheetBreakdown(problems, progressEntries),
      topicBreakdown: getTopicBreakdown(problems, progressEntries),
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}

function calculateStreak(dates: Array<Date | string>): number {
  if (dates.length === 0) return 0;
  const uniqueDays = [
    ...new Set(dates.map((d) => new Date(d).toISOString().split("T")[0])),
  ].sort((a, b) => b.localeCompare(a));

  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]);
    const curr = new Date(uniqueDays[i]);
    if (Math.round((prev.getTime() - curr.getTime()) / 86400000) === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}
