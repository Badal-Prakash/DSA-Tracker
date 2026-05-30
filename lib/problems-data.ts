import fs from "fs/promises";
import path from "path";

export async function getProblemsData() {
  const filePath = path.join(process.cwd(), "problems/problems.json");
  const content = await fs.readFile(filePath, "utf8");
  return JSON.parse(content);
}
