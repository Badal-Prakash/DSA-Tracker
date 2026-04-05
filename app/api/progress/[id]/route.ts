import { NextRequest, NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import { Progress } from "@/models/Progress";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await connectDatabase();

    const { id } = await params;

    const progress = await Progress.findOne({ problemId: id });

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
    await connectDatabase();

    const { id } = await params;

    const body = await request.json();
    const { solved, bookmarked, notes } = body;

    const updateData: any = {};
    if (solved !== undefined) updateData.solved = solved;
    if (bookmarked !== undefined) updateData.bookmarked = bookmarked;
    if (notes !== undefined) updateData.notes = notes;

    const progress = await Progress.findOneAndUpdate(
      { problemId: id },
      updateData,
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
