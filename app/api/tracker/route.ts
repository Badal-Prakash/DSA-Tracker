import { NextRequest, NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import { Problem, ProblemDocument } from "@/models/Problem";
import { Progress, ProgressDocument } from "@/models/Progress";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDatabase();

    const problems = (await Problem.find().lean()) as unknown as ProblemDocument[];
    const progressEntries = (await Progress.find({ userId: user.id }).lean()) as unknown as ProgressDocument[];

    const totalProblems = problems.length;
    const solvedProblems = progressEntries.filter(p => p.solved).length;

    // Difficulty stats for the user
    const solvedProblemIds = new Set(
      progressEntries.filter(p => p.solved).map(p => p.problemId.toString())
    );

    const difficultyStats = {
      Easy: problems.filter(p => p.difficulty === 'Easy' && solvedProblemIds.has(p._id.toString())).length,
      Medium: problems.filter(p => p.difficulty === 'Medium' && solvedProblemIds.has(p._id.toString())).length,
      Hard: problems.filter(p => p.difficulty === 'Hard' && solvedProblemIds.has(p._id.toString())).length,
    };

    const sheets: Record<string, { total: number; solved: number }> = {};
    problems.forEach(p => {
      if (!sheets[p.sheet]) {
        sheets[p.sheet] = { total: 0, solved: 0 };
      }
      sheets[p.sheet].total++;
      if (solvedProblemIds.has(p._id.toString())) {
        sheets[p.sheet].solved++;
      }
    });

    const topics: Record<string, { total: number; solved: number }> = {};
    problems.forEach(p => {
      const topic = p.topic || 'Unknown';
      if (!topics[topic]) {
        topics[topic] = { total: 0, solved: 0 };
      }
      topics[topic].total++;
      if (solvedProblemIds.has(p._id.toString())) {
        topics[topic].solved++;
      }
    });

    return NextResponse.json({
      totalProblems,
      totalSolved: solvedProblems,
      difficultyStats,
      sheets,
      topics,
      problems: problems.map(p => ({
        title: p.title,
        link: p.link,
        difficulty: p.difficulty,
        topic: p.topic,
        sheet: p.sheet,
        status: solvedProblemIds.has(p._id.toString()) ? 'Solved' : 'Unsolved'
      }))
    });
  } catch (error) {
    console.error("Error fetching tracker data:", error);
    return NextResponse.json({ error: "Failed to fetch tracker data" }, { status: 500 });
  }
}
