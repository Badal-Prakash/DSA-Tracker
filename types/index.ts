export type Problem = {
  _id: string;
  title: string;
  link: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  companies: string[];
  sources: string[];
  sheet: string;
  order: number;
  // Optional alias fields used by some sheet data sources
  name?: string;
  category?: string;
  leetcodeUrl?: string;
  youtubeUrl?: string;
  articleUrl?: string;
};

export type ProgressStatus = "not_started" | "attempted" | "solved";

export type Progress = {
  _id: string;
  userId?: string;
  problemId: string;
  status?: ProgressStatus;
  solved: boolean;
  bookmarked: boolean;
  notes: string;
  updatedAt: string;
  solvedAt?: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
};

export type StatusFilter =
  | "unsolved"
  | ProgressStatus
  | "bookmarked"
  | "noted"
  | "review";

export type ProblemSortBy =
  | "sheet_order"
  | "updated_desc"
  | "difficulty"
  | "title";

export type GoalStats = {
  dailySolvedTarget: number;
  solvedToday: number;
  remaining: number;
  completionPercentage: number;
};

export type StatsActivityPoint = {
  date: string;
  solved: number;
  attempted: number;
  bookmarked: number;
};

export type StatsSheetBreakdown = {
  sheet: string;
  label: string;
  total: number;
  solved: number;
  attempted: number;
  completionPercentage: number;
};

export type StatsTopicBreakdown = {
  topic: string;
  total: number;
  solved: number;
  attempted: number;
  bookmarked: number;
  completionPercentage: number;
};

export type Stats = {
  totalSolved: number;
  totalProblems: number;
  progressPercentage: number;
  streak: number;
  bookmarked: number;
  attempted: number;
  dueReviews: number;
  notesCount: number;
  solvedToday: number;
  goal: GoalStats;
  activity: StatsActivityPoint[];
  sheetBreakdown: StatsSheetBreakdown[];
  topicBreakdown: StatsTopicBreakdown[];
  // Optional fields used by dashboard components
  easyCount?: number;
  mediumCount?: number;
  hardCount?: number;
  contestRating?: number;
};
