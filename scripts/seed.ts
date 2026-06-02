import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local before anything else
try {
  const envFile = readFileSync(resolve(process.cwd(), ".env.local"), "utf-8");
  for (const line of envFile.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key) process.env[key] = value;
  }
  console.log("Loaded .env.local");
} catch {
  console.error("Could not load .env.local — make sure it exists");
  process.exit(1);
}

type Difficulty = "Easy" | "Medium" | "Hard";

type RawProblem = {
  title: string;
  platform_link: string;
  difficulty: string;
  companies?: string[];
};

type RawGroup = {
  group_name: string;
  problems: RawProblem[];
};

type RawSheet = {
  curriculum: RawGroup[];
};

type SeedProblem = {
  title: string;
  link: string;
  difficulty: Difficulty;
  topic: string;
  companies: string[];
  sources: string[];
  sheet: string;
  order: number;
};

function normalizeDifficulty(d: string): Difficulty {
  if (d === "Easy" || d === "Medium" || d === "Hard") return d;
  // "Mixed" and anything else → "Medium"
  return "Medium";
}

(async () => {
  const { default: connectDatabase } = await import("@/lib/db");
  const { Problem } = await import("@/models/Problem");

  const files = [
    { path: "./problems/A2Z.json", slug: "a2z-sheet" },
    { path: "./problems/SDE.json", slug: "sde-sheet" },
    { path: "./problems/Core.json", slug: "core-sheet" },
  ];

  const allProblems: SeedProblem[] = [];

  for (const { path, slug } of files) {
    const raw = readFileSync(resolve(process.cwd(), path), "utf-8");
    const data = JSON.parse(raw) as RawSheet;

    const problems = data.curriculum.flatMap((group, groupIdx) => {
      return group.problems.map((p, probIdx) => ({
        title: p.title,
        link: p.platform_link,
        difficulty: normalizeDifficulty(p.difficulty),
        topic: group.group_name,
        companies: p.companies ?? [],
        sources: [path.split('/').pop()!],
        sheet: slug,
        order: groupIdx * 1000 + probIdx,
      }));
    });

    allProblems.push(...problems);
    console.log(`Loaded ${problems.length} problems from ${path}`);
  }

  try {
    await connectDatabase();

    console.log("\nClearing existing problems...");
    await Problem.deleteMany({});

    console.log("Seeding problems...");
    await Problem.insertMany(allProblems);
    console.log(`\n✓ Seeded ${allProblems.length} problems successfully!`);
  } catch (error) {
    console.error("Seeding failed:", error);
  } finally {
    process.exit(0);
  }
})();
