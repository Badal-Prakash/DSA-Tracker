import { NextRequest, NextResponse } from "next/server";
import { FilterQuery } from "mongoose";
import connectDatabase from "@/lib/db";
import { Problem, type ProblemDocument } from "@/models/Problem";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  try {
    await connectDatabase();

    const { searchParams } = new URL(request.url);
    const sheet = searchParams.get("sheet");
    const difficulty = searchParams.get("difficulty");
    const topic = searchParams.get("topic");
    const search = searchParams.get("search");

    const filter: FilterQuery<ProblemDocument> = {};
    if (sheet) {
      const sourceName = sheet.replace("-sheet", ".json");
      filter.$or = [
        { sheet: sheet },
        { sources: sourceName },
      ];
    }
    if (difficulty) filter.difficulty = difficulty;
    if (topic) filter.topic = topic;
    if (search) {
      const searchRegex = { $regex: escapeRegex(search), $options: "i" };
      filter.$and = [
        ...(filter.$and ?? []),
        {
          $or: [
            { title: searchRegex },
            { topic: searchRegex },
            { companies: searchRegex },
          ],
        },
      ];
    }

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
