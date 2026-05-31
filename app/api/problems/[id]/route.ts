import { NextRequest, NextResponse } from "next/server";
import connectDatabase from "@/lib/db";
import { getAuthenticatedUserFromRequest } from "@/lib/auth";
import { Problem } from "@/models/Problem";

async function requireAdmin(request: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    await connectDatabase();
    const { id } = await params;
    const body = await request.json();
    const { title, link, difficulty, topic, companies, sheet } = body;

    const update: Record<string, unknown> = {};
    if (title?.trim()) update.title = title.trim();
    if (link?.trim()) update.link = link.trim();
    if (["Easy", "Medium", "Hard"].includes(difficulty)) update.difficulty = difficulty;
    if (topic?.trim()) update.topic = topic.trim();
    if (sheet?.trim()) update.sheet = sheet.trim();
    if (Array.isArray(companies)) update.companies = companies;

    const problem = await Problem.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!problem) return NextResponse.json({ error: "Problem not found" }, { status: 404 });

    return NextResponse.json(problem);
  } catch (error) {
    console.error("Error updating problem:", error);
    return NextResponse.json({ error: "Failed to update problem" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    await connectDatabase();
    const { id } = await params;
    const problem = await Problem.findByIdAndDelete(id);
    if (!problem) return NextResponse.json({ error: "Problem not found" }, { status: 404 });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting problem:", error);
    return NextResponse.json({ error: "Failed to delete problem" }, { status: 500 });
  }
}
