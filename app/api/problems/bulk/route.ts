import { NextRequest, NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { Problem } from "@/models/Problem";

type ProblemInput = {
  title: string;
  link: string;
  difficulty: string;
  topic: string;
  companies: unknown;
  sheet: string;
};

type LeanWithOrder = { order?: number };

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
    const { problems } = body as { problems: ProblemInput[] };

    if (!Array.isArray(problems) || problems.length === 0) {
      return NextResponse.json({ error: "problems must be a non-empty array" }, { status: 400 });
    }

    if (problems.length > 200) {
      return NextResponse.json({ error: "Maximum 200 problems per import" }, { status: 400 });
    }

    for (let i = 0; i < problems.length; i++) {
      const p = problems[i];
      if (!p.title?.trim()) return NextResponse.json({ error: `Problem at index ${i} missing title` }, { status: 400 });
      if (!p.link?.trim()) return NextResponse.json({ error: `Problem at index ${i} missing link` }, { status: 400 });
      if (!p.topic?.trim()) return NextResponse.json({ error: `Problem at index ${i} missing topic` }, { status: 400 });
      if (!p.sheet?.trim()) return NextResponse.json({ error: `Problem at index ${i} missing sheet` }, { status: 400 });
      if (!["Easy", "Medium", "Hard"].includes(p.difficulty)) {
        return NextResponse.json({ error: `Problem at index ${i} has invalid difficulty "${p.difficulty}"` }, { status: 400 });
      }
    }

    const sheets = [...new Set(problems.map((p) => p.sheet))];
    const orderMap: Record<string, number> = {};
    await Promise.all(
      sheets.map(async (sheet) => {
        const last = await Problem.findOne({ sheet }).sort({ order: -1 }).select("order").lean<LeanWithOrder>();
        orderMap[sheet] = last?.order ?? 0;
      })
    );

    const docs = problems.map((p) => {
      orderMap[p.sheet] += 1;
      return {
        title: p.title.trim(),
        link: p.link.trim(),
        difficulty: p.difficulty as "Easy" | "Medium" | "Hard",
        topic: p.topic.trim(),
        companies: Array.isArray(p.companies) ? (p.companies as unknown[]).map(String) : [],
        sources: [] as string[],
        sheet: p.sheet.trim(),
        order: orderMap[p.sheet],
      };
    });

    const inserted = await Problem.insertMany(docs, { ordered: true });

    return NextResponse.json({ inserted: inserted.length }, { status: 201 });
  } catch (error) {
    console.error("Error bulk importing problems:", error);
    return NextResponse.json({ error: "Failed to import problems" }, { status: 500 });
  }
}
