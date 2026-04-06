export type Problem = {
  _id: string;
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  companies: string[];
  sheet: "a2z" | "sde" | "core";
  order: number;
};

export type Progress = {
  _id: string;
  userId?: string;
  problemId: string;
  solved: boolean;
  bookmarked: boolean;
  notes: string;
  updatedAt: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type ProgressStatus = "not_started" | "attempted" | "solved";

export type Stats = {
  totalSolved: number;
  totalProblems: number;
  progressPercentage: number;
  streak: number;
  bookmarked: number;
};
