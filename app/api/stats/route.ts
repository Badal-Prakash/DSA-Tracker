import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import connectDatabase from "@/lib/db";
import { ensureProgressIndexes } from "@/lib/progress";
import {
  deriveProgressStatus,
  getActivityByDay,
  getGoalStats,
  getSheetBreakdown,
  getSolvedToday,
  getTopicBreakdown,
  isReviewDue,
} from "@/lib/progress-insights";
import { Problem } from "@/models/Problem";
import { Progress } from "@/models/Progress";
import { type Problem as ProblemRecord, type Progress as ProgressRecord } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();
    await ensureProgressIndexes();

    const [problems, progressEntries] = await Promise.all([
      Problem.find().lean<ProblemRecord[]>(),
      Progress.find({ userId: user.id }).lean<ProgressRecord[]>(),
    ]);

    const totalProblems = problems.length;
    const solvedProgress = progressEntries.filter((entry) => entry.solved).length;
    const attemptedProgress = progressEntries.filter(
      (entry) => deriveProgressStatus(entry) === "attempted",
    ).length;
    const bookmarkedProgress = progressEntries.filter((entry) => entry.bookmarked).length;
    const notesCount = progressEntries.filter((entry) => entry.notes.trim().length > 0).length;
    const dueReviews = progressEntries.filter((entry) => isReviewDue(entry)).length;
    const solvedEntries = progressEntries
      .filter((entry) => entry.solved)
      .map((entry) => entry.updatedAt);
    const streak = calculateStreak(solvedEntries);
    const solvedToday = getSolvedToday(progressEntries);
    const progressPercentage =
      totalProblems > 0 ? (solvedProgress / totalProblems) * 100 : 0;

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
      goal: getGoalStats(progressEntries),
      activity: getActivityByDay(progressEntries),
      sheetBreakdown: getSheetBreakdown(problems, progressEntries),
      topicBreakdown: getTopicBreakdown(problems, progressEntries),
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 },
    );
  }
}

function calculateStreak(dates: Array<Date | string>): number {
  if (dates.length === 0) return 0;

  // Get unique days as YYYY-MM-DD strings
  const uniqueDays = [
    ...new Set(
      dates.map((d) => new Date(d).toISOString().split("T")[0])
    ),
  ].sort((a, b) => b.localeCompare(a)); // newest first

  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  // Streak must start from today or yesterday
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]);
    const curr = new Date(uniqueDays[i]);
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}
