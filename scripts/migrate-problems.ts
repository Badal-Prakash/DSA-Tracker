import connectDatabase from "../lib/db";
import { Problem } from "../models/Problem";
import fs from "fs/promises";
import path from "path";

type SourceProblem = {
  title: string;
  link: string;
  difficulty?: string;
  topic?: string;
  sheet: string;
};

async function migrate() {
  try {
    await connectDatabase();
    console.log("Connected to database.");

    const filePath = path.join(process.cwd(), "problems/problems.json");
    const content = await fs.readFile(filePath, "utf8");
    const problems = JSON.parse(content) as SourceProblem[];

    console.log(`Found ${problems.length} problems to migrate.`);

    // Clear existing problems to avoid duplicates during initial migration
    await Problem.deleteMany({});
    console.log("Cleared existing problems.");

    const entries = problems.map((p, index) => ({
      title: p.title,
      link: p.link,
      difficulty: p.difficulty === "Easy" || p.difficulty === "Medium" || p.difficulty === "Hard"
        ? p.difficulty
        : "Medium",
      topic: p.topic || "General",
      sheet: p.sheet,
      order: index + 1,
      companies: [],
      sources: [],
    }));

    await Problem.insertMany(entries);
    console.log(`Successfully migrated ${entries.length} problems.`);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

migrate();
