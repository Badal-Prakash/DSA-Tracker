import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import connectDatabase from "@/lib/db";
import { ensureProgressIndexes } from "@/lib/progress";
import { getNextProgressState } from "@/lib/progress-insights";
import { Progress } from "@/models/Progress";
import { type Progress as ProgressRecord } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();
    await ensureProgressIndexes();

    const { id } = await params;

    const progress = await Progress.findOne({ userId: user.id, problemId: id });

    if (!progress) {
      return NextResponse.json(null, { status: 404 });
    }

    return NextResponse.json(progress);
  } catch (error) {
    console.error("Error fetching progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch progress" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();
    await ensureProgressIndexes();

    const { id } = await params;

    const body = await request.json();
    const { status, solved, bookmarked, notes } = body;
    const existingProgress = await Progress.findOne({
      userId: user.id,
      problemId: id,
    }).lean<ProgressRecord | null>();
    const nextProgressState = getNextProgressState(existingProgress, {
      status,
      solved,
      bookmarked,
      notes,
    });

    const updateData: any = {};
    updateData.status = nextProgressState.status;
    updateData.solved = nextProgressState.solved;
    updateData.bookmarked = nextProgressState.bookmarked;
    updateData.notes = nextProgressState.notes;

    const progress = await Progress.findOneAndUpdate(
      { userId: user.id, problemId: id },
      { ...updateData, userId: user.id, problemId: id },
      { new: true, upsert: true },
    );

    return NextResponse.json(progress);
  } catch (error) {
    console.error("Error updating progress:", error);
    return NextResponse.json(
      { error: "Failed to update progress" },
      { status: 500 },
    );
  }
}
