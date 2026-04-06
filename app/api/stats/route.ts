import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import connectDatabase from "@/lib/db";
import { ensureProgressIndexes } from "@/lib/progress";
import { Problem } from "@/models/Problem";
import { Progress } from "@/models/Progress";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();
    await ensureProgressIndexes();

    const totalProblems = await Problem.countDocuments();
    const solvedProgress = await Progress.countDocuments({ userId: user.id, solved: true });
    const bookmarkedProgress = await Progress.countDocuments({
      userId: user.id,
      bookmarked: true,
    });

    const solvedEntries = await Progress.find({ userId: user.id, solved: true })
      .select("updatedAt")
      .sort({ updatedAt: -1 });

    const streak = calculateStreak(solvedEntries.map((e) => e.updatedAt));

    const progressPercentage =
      totalProblems > 0 ? (solvedProgress / totalProblems) * 100 : 0;

    return NextResponse.json({
      totalSolved: solvedProgress,
      totalProblems,
      progressPercentage,
      streak,
      bookmarked: bookmarkedProgress,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 },
    );
  }
}

function calculateStreak(dates: Date[]): number {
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
