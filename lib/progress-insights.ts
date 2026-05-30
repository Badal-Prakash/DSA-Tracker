import { getSheetLabel } from "@/lib/sheets";
import {
  GoalStats,
  Problem,
  Progress,
  ProgressStatus,
  StatsActivityPoint,
  StatsSheetBreakdown,
  StatsTopicBreakdown,
} from "@/types";

const DAY_IN_MS = 86_400_000;

export const DEFAULT_DAILY_SOLVED_TARGET = 3;

type ProgressPatch = Partial<
  Pick<Progress, "status" | "solved" | "bookmarked" | "notes">
>;

type ProblemProgressEntry = {
  problem: Problem;
  progress: Progress | null;
  status: ProgressStatus;
  daysSinceUpdated: number | null;
  reviewDue: boolean;
};

function getDateKey(date: Date) {
  return date.toISOString().split("T")[0];
}

function fallbackStatusFromSignals({
  solved,
  bookmarked,
  notes,
}: {
  solved?: boolean;
  bookmarked?: boolean;
  notes?: string;
}) {
  if (solved) {
    return "solved";
  }

  if (bookmarked || notes?.trim()) {
    return "attempted";
  }

  return "not_started";
}

export function isProgressStatus(value: unknown): value is ProgressStatus {
  return value === "not_started" || value === "attempted" || value === "solved";
}

export function deriveProgressStatus(progress?: Partial<Progress> | null): ProgressStatus {
  if (!progress) {
    return "not_started";
  }

  if (isProgressStatus(progress.status)) {
    return progress.status;
  }

  return fallbackStatusFromSignals(progress);
}

export function getNextProgressState(
  existing: Partial<Progress> | null | undefined,
  updates: ProgressPatch,
) {
  const bookmarked = updates.bookmarked ?? existing?.bookmarked ?? false;
  const notes = updates.notes ?? existing?.notes ?? "";
  const explicitStatus = isProgressStatus(updates.status) ? updates.status : undefined;
  const statusFromSolved =
    typeof updates.solved === "boolean"
      ? updates.solved
        ? "solved"
        : fallbackStatusFromSignals({ bookmarked, notes })
      : undefined;
  const existingStatus = isProgressStatus(existing?.status) ? existing.status : undefined;

  const status =
    explicitStatus ??
    statusFromSolved ??
    (existingStatus && existingStatus !== "not_started"
      ? existingStatus
      : fallbackStatusFromSignals({
          solved: existing?.solved,
          bookmarked,
          notes,
        }));

  return {
    status,
    solved: status === "solved",
    bookmarked,
    notes,
  };
}

export function getProgressMap(progressData: Progress[]) {
  return new Map(
    progressData.map((progress) => [progress.problemId?.toString(), progress]),
  );
}

export function getDaysSinceUpdated(
  updatedAt?: string | Date,
  now = new Date(),
) {
  if (!updatedAt) {
    return null;
  }

  const updatedDate = new Date(updatedAt);

  if (Number.isNaN(updatedDate.getTime())) {
    return null;
  }

  return Math.floor((now.getTime() - updatedDate.getTime()) / DAY_IN_MS);
}

export function isReviewDue(progress?: Progress | null, now = new Date()) {
  if (!progress?.updatedAt) {
    return false;
  }

  const status = deriveProgressStatus(progress);
  const daysSinceUpdated = getDaysSinceUpdated(progress.updatedAt, now);

  if (daysSinceUpdated === null) {
    return false;
  }

  if (status === "attempted") {
    return daysSinceUpdated >= 2;
  }

  if (status === "solved") {
    return Boolean(progress.bookmarked || progress.notes.trim()) && daysSinceUpdated >= 7;
  }

  return Boolean(progress.bookmarked || progress.notes.trim()) && daysSinceUpdated >= 3;
}

export function getSolvedToday(progressData: Progress[], now = new Date()) {
  const todayKey = getDateKey(now);

  return progressData.filter((progress) => {
    if (deriveProgressStatus(progress) !== "solved") {
      return false;
    }

    return getDateKey(new Date(progress.updatedAt)) === todayKey;
  }).length;
}

export function getGoalStats(progressData: Progress[], now = new Date()): GoalStats {
  const solvedToday = getSolvedToday(progressData, now);
  const remaining = Math.max(0, DEFAULT_DAILY_SOLVED_TARGET - solvedToday);

  return {
    dailySolvedTarget: DEFAULT_DAILY_SOLVED_TARGET,
    solvedToday,
    remaining,
    completionPercentage:
      DEFAULT_DAILY_SOLVED_TARGET > 0
        ? Math.min(100, (solvedToday / DEFAULT_DAILY_SOLVED_TARGET) * 100)
        : 0,
  };
}

export function getActivityByDay(
  progressData: Progress[],
  days = 14,
  now = new Date(),
): StatsActivityPoint[] {
  const dayBuckets = Array.from({ length: days }, (_, index) => {
    const currentDate = new Date(now.getTime() - (days - index - 1) * DAY_IN_MS);

    return {
      date: getDateKey(currentDate),
      solved: 0,
      attempted: 0,
      bookmarked: 0,
    };
  });

  const bucketMap = new Map(dayBuckets.map((bucket) => [bucket.date, bucket]));

  progressData.forEach((progress) => {
    const bucket = bucketMap.get(getDateKey(new Date(progress.updatedAt)));

    if (!bucket) {
      return;
    }

    const status = deriveProgressStatus(progress);

    if (status === "solved") {
      bucket.solved += 1;
    } else if (status === "attempted") {
      bucket.attempted += 1;
    }

    if (progress.bookmarked) {
      bucket.bookmarked += 1;
    }
  });

  return dayBuckets;
}

export function getSheetBreakdown(
  problems: Problem[],
  progressData: Progress[],
): StatsSheetBreakdown[] {
  const progressMap = getProgressMap(progressData);
  const breakdown = new Map<string, StatsSheetBreakdown>();

  problems.forEach((problem) => {
    const current = breakdown.get(problem.sheet) ?? {
      sheet: problem.sheet,
      label: getSheetLabel(problem.sheet),
      total: 0,
      solved: 0,
      attempted: 0,
      completionPercentage: 0,
    };
    const progress = progressMap.get(problem._id?.toString());
    const status = deriveProgressStatus(progress);

    current.total += 1;
    if (status === "solved") {
      current.solved += 1;
    } else if (status === "attempted") {
      current.attempted += 1;
    }

    breakdown.set(problem.sheet, current);
  });

  return Array.from(breakdown.values())
    .map((entry) => ({
      ...entry,
      completionPercentage: entry.total > 0 ? (entry.solved / entry.total) * 100 : 0,
    }))
    .sort((first, second) => first.label.localeCompare(second.label));
}

export function getTopicBreakdown(
  problems: Problem[],
  progressData: Progress[],
  limit = 8,
): StatsTopicBreakdown[] {
  const progressMap = getProgressMap(progressData);
  const breakdown = new Map<string, StatsTopicBreakdown>();

  problems.forEach((problem) => {
    const current = breakdown.get(problem.topic) ?? {
      topic: problem.topic,
      total: 0,
      solved: 0,
      attempted: 0,
      bookmarked: 0,
      completionPercentage: 0,
    };
    const progress = progressMap.get(problem._id?.toString());
    const status = deriveProgressStatus(progress);

    current.total += 1;
    if (status === "solved") {
      current.solved += 1;
    } else if (status === "attempted") {
      current.attempted += 1;
    }

    if (progress?.bookmarked) {
      current.bookmarked += 1;
    }

    breakdown.set(problem.topic, current);
  });

  return Array.from(breakdown.values())
    .map((entry) => ({
      ...entry,
      completionPercentage: entry.total > 0 ? (entry.solved / entry.total) * 100 : 0,
    }))
    .sort((first, second) => {
      if (first.completionPercentage !== second.completionPercentage) {
        return first.completionPercentage - second.completionPercentage;
      }

      if (first.total !== second.total) {
        return second.total - first.total;
      }

      return first.topic.localeCompare(second.topic);
    })
    .slice(0, limit);
}

function toProblemProgressEntries(
  problems: Problem[],
  progressData: Progress[],
  now = new Date(),
) {
  const progressMap = getProgressMap(progressData);

  return problems.map((problem) => {
    const progress = progressMap.get(problem._id?.toString()) ?? null;

    return {
      problem,
      progress,
      status: deriveProgressStatus(progress),
      daysSinceUpdated: getDaysSinceUpdated(progress?.updatedAt, now),
      reviewDue: isReviewDue(progress, now),
    } satisfies ProblemProgressEntry;
  });
}

export function buildPracticeFocus(
  problems: Problem[],
  progressData: Progress[],
  limit = 6,
) {
  const entries = toProblemProgressEntries(problems, progressData);
  const focusItems: Array<
    ProblemProgressEntry & {
      reason: string;
    }
  > = [];
  const usedProblemIds = new Set<string>();
  const weakestTopics = getTopicBreakdown(problems, progressData, 4)
    .filter((topic) => topic.total >= 2 && topic.completionPercentage < 70)
    .map((topic) => topic.topic);

  function addItem(
    items: Array<ProblemProgressEntry & { reason: string }>,
  ) {
    items.forEach((item) => {
      if (focusItems.length >= limit || usedProblemIds.has(item.problem._id)) {
        return;
      }

      usedProblemIds.add(item.problem._id);
      focusItems.push(item);
    });
  }

  addItem(
    entries
      .filter((entry) => entry.status === "attempted")
      .sort(
        (first, second) =>
          (second.reviewDue ? 1 : 0) - (first.reviewDue ? 1 : 0) ||
          (second.daysSinceUpdated ?? -1) - (first.daysSinceUpdated ?? -1),
      )
      .map((entry) => ({
        ...entry,
        reason: entry.reviewDue
          ? "Retry this attempt before it gets cold."
          : "You already started this one.",
      })),
  );

  addItem(
    entries
      .filter((entry) => entry.progress?.bookmarked && entry.status !== "solved")
      .sort(
        (first, second) =>
          (second.daysSinceUpdated ?? -1) - (first.daysSinceUpdated ?? -1),
      )
      .map((entry) => ({
        ...entry,
        reason: "You bookmarked this for a follow-up round.",
      })),
  );

  addItem(
    entries
      .filter(
        (entry) =>
          weakestTopics.includes(entry.problem.topic) && entry.status !== "solved",
      )
      .sort((first, second) => first.problem.order - second.problem.order)
      .map((entry) => ({
        ...entry,
        reason: `Build momentum in ${entry.problem.topic}.`,
      })),
  );

  addItem(
    entries
      .filter((entry) => entry.status !== "solved")
      .sort((first, second) => first.problem.order - second.problem.order)
      .map((entry) => ({
        ...entry,
        reason: "Continue your sheet in order.",
      })),
  );

  return focusItems.slice(0, limit);
}

export function buildRevisionBuckets(
  problems: Problem[],
  progressData: Progress[],
) {
  const entries = toProblemProgressEntries(problems, progressData);

  return {
    retrySoon: entries
      .filter((entry) => entry.status === "attempted")
      .sort(
        (first, second) =>
          (second.daysSinceUpdated ?? -1) - (first.daysSinceUpdated ?? -1),
      ),
    reviewSolved: entries
      .filter((entry) => entry.status === "solved" && entry.reviewDue)
      .sort(
        (first, second) =>
          (second.daysSinceUpdated ?? -1) - (first.daysSinceUpdated ?? -1),
      ),
    savedForLater: entries
      .filter(
        (entry) => entry.progress?.bookmarked && entry.status === "not_started",
      )
      .sort(
        (first, second) =>
          (first.daysSinceUpdated ?? Number.MAX_SAFE_INTEGER) -
          (second.daysSinceUpdated ?? Number.MAX_SAFE_INTEGER),
      ),
    notesToRevisit: entries
      .filter(
        (entry) =>
          Boolean(entry.progress?.notes.trim()) &&
          entry.status !== "attempted" &&
          entry.status !== "solved",
      )
      .sort(
        (first, second) =>
          (first.daysSinceUpdated ?? Number.MAX_SAFE_INTEGER) -
          (second.daysSinceUpdated ?? Number.MAX_SAFE_INTEGER),
      ),
    focus: buildPracticeFocus(problems, progressData, 8),
  };
}
