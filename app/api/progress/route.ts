import { NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import { Progress } from "@/models/Progress";

export async function GET() {
  try {
    await connectDatabase();

    const progress = await Progress.find({});

    return NextResponse.json(progress);
  } catch (error) {
    console.error("Error fetching progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch progress" },
      { status: 500 },
    );
  }
}
