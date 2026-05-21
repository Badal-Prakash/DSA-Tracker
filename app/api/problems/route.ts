import { NextRequest, NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import { Problem } from "@/models/Problem";

export async function GET(request: NextRequest) {
  try {
    await connectDatabase();

    const { searchParams } = new URL(request.url);
    const sheet = searchParams.get("sheet");
    const difficulty = searchParams.get("difficulty");
    const topic = searchParams.get("topic");
    const search = searchParams.get("search");

    const filter: any = {};
    if (sheet) {
      const sourceName = sheet.replace("-sheet", ".json");
      filter.$or = [
        { sheet: sheet },
        { sources: sourceName },
      ];
    }
    if (difficulty) filter.difficulty = difficulty;
    if (topic) filter.topic = topic;
    // Bug 2 & 3 fix: apply text search on title
    if (search) filter.title = { $regex: search, $options: "i" };

    const problems = await Problem.find(filter).sort({ order: 1 });

    return NextResponse.json(problems);
  } catch (error) {
    console.error("Error fetching problems:", error);
    return NextResponse.json(
      { error: "Failed to fetch problems" },
      { status: 500 },
    );
  }
}
