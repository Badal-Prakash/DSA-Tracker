import { Problem } from "@/types";

const TOPIC_ALIASES: Record<string, string> = {
  "Dynamic Programming": "DP",
};

export function normalizeTopic(topic: string) {
  const trimmedTopic = topic.trim();

  if (!trimmedTopic) {
    return "";
  }

  return (TOPIC_ALIASES[trimmedTopic] ?? trimmedTopic).toLowerCase();
}

export function matchesTopic(problemTopic: string, selectedTopic: string) {
  return normalizeTopic(problemTopic) === normalizeTopic(selectedTopic);
}

export function getTopicOptions(problems: Problem[]) {
  return Array.from(
    new Set(problems.map((problem) => problem.topic.trim()).filter(Boolean)),
  ).sort((firstTopic, secondTopic) => firstTopic.localeCompare(secondTopic));
}
