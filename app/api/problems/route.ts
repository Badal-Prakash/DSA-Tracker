import { NextRequest, NextResponse } from "next/server";
import { FilterQuery } from "mongoose";
import connectDatabase from "@/lib/db";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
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
      filter.sheet = sheet;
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

export async function POST(request: NextRequest) {
  try {
    await connectDatabase();

    const authUser = await getAuthenticatedUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authUser.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { title, link, difficulty, topic, companies, sheet } = body;

    if (!title?.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (!link?.trim()) {
      return NextResponse.json({ error: "Link is required" }, { status: 400 });
    }
    if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
      return NextResponse.json({ error: "Invalid difficulty" }, { status: 400 });
    }
    if (!topic?.trim()) {
      return NextResponse.json({ error: "Topic is required" }, { status: 400 });
    }
    if (!sheet?.trim()) {
      return NextResponse.json({ error: "Sheet is required" }, { status: 400 });
    }

    // Find the highest order in this sheet so we append to the end
    const last = await Problem.findOne({ sheet }).sort({ order: -1 }).select("order");
    const nextOrder = (last?.order ?? 0) + 1;

    const problem = await Problem.create({
      title: title.trim(),
      link: link.trim(),
      difficulty,
      topic: topic.trim(),
      companies: Array.isArray(companies) ? companies : [],
      sources: [],
      sheet: sheet.trim(),
      order: nextOrder,
    });

    return NextResponse.json(problem, { status: 201 });
  } catch (error) {
    console.error("Error creating problem:", error);
    return NextResponse.json(
      { error: "Failed to create problem" },
      { status: 500 }
    );
  }
}
