import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const difficultyClasses = {
  Easy: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
  Medium:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
  Hard: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
};

export const statusClasses = {
  not_started:
    "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400",
  attempted: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
  solved:
    "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
};

export const statusLabel = {
  not_started: "Not Started",
  attempted: "Attempted",
  solved: "Solved",
};
