import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import connectDatabase from "@/lib/db";
import { ensureProgressIndexes } from "@/lib/progress";
import { Progress } from "@/models/Progress";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();
    await ensureProgressIndexes();

    const progress = await Progress.find({ userId: user.id }).sort({ updatedAt: -1 });

    return NextResponse.json(progress);
  } catch (error) {
    console.error("Error fetching progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch progress" },
      { status: 500 },
    );
  }
}
