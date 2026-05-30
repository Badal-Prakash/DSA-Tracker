import { Progress } from "@/models/Progress";

let progressIndexesEnsured = false;

export async function ensureProgressIndexes() {
  if (progressIndexesEnsured) {
    return;
  }

  const indexes = await Progress.collection.indexes().catch(() => []);
  const legacyProblemIndex = indexes.find((index) => index.name === "problemId_1");

  if (legacyProblemIndex?.name) {
    await Progress.collection.dropIndex(legacyProblemIndex.name).catch((error: { codeName?: string }) => {
      if (error.codeName !== "IndexNotFound") {
        throw error;
      }
    });
  }

  await Progress.collection.createIndex(
    { userId: 1, problemId: 1 },
    { unique: true, background: true },
  );

  progressIndexesEnsured = true;
}
