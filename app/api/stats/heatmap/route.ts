import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import connectDatabase from "@/lib/db";
import { Progress } from "@/models/Progress";
import { type Progress as ProgressRecord } from "@/types";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();

    const oneYearAgo = new Date();
    oneYearAgo.setDate(oneYearAgo.getDate() - 365);

    const progressEntries = await Progress.find({
      userId: user.id,
      solved: true,
      updatedAt: { $gte: oneYearAgo },
    })
      .select("updatedAt solvedAt")
      .lean<ProgressRecord[]>();

    // Count solved per day
    const dayMap: Record<string, number> = {};

    for (const entry of progressEntries) {
      const dateStr = new Date(entry.solvedAt ?? entry.updatedAt)
        .toISOString()
        .split("T")[0];
      dayMap[dateStr] = (dayMap[dateStr] ?? 0) + 1;
    }

    const result = Object.entries(dayMap).map(([date, count]) => ({
      date,
      count,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching heatmap data:", error);
    return NextResponse.json(
      { error: "Failed to fetch heatmap data" },
      { status: 500 }
    );
  }
}
