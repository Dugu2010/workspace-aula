import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(minutes: number | null): string {
  if (!minutes) return "—";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toString();
}

export function formatDate(dateString: string | null): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function difficultyColor(difficulty: string): string {
  const colors: Record<string, string> = {
    beginner: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    intermediate: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    advanced: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    expert: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  };
  return colors[difficulty] || colors.beginner;
}

export function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

export function levelProgress(xp: number, level: number): number {
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const levelXp = xp - currentLevelXp;
  const needed = nextLevelXp - currentLevelXp;
  return Math.min((levelXp / needed) * 100, 100);
}

export const exerciseTypeLabel: Record<string, string> = {
  output_prediction: "Output Prediction",
  debugging: "Debugging",
  code_completion: "Code Completion",
  bug_fixing: "Bug Fixing",
  refactoring: "Refactoring",
  optimization: "Optimization",
  numeric_answer: "Numerical Problem",
};

// Non-programming subjects (accountancy, commerce) carry language
// "accounting" and are graded from a typed numerical answer.
export function isNumericExercise(language: string | null | undefined): boolean {
  return !!language && language !== "python";
}

export function labeledExerciseType(exercise: { exercise_type: string; language?: string }): string {
  if (isNumericExercise(exercise.language)) return "Numerical Problem";
  return exerciseTypeLabel[exercise.exercise_type] || exercise.exercise_type;
}

export type SandboxLanguage = "python" | "javascript" | "html";

// Find the first runnable code block in lesson markdown so the "Try it
// Yourself" sandbox can prefill with lesson-relevant starter code. Skips
// non-runnable fences (bash, sql, plain text, etc.).
export function extractStarterCode(content: string): { code: string; language: SandboxLanguage } | null {
  const fenceRegex = /```[ \t]*([^\n]*)\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = fenceRegex.exec(content)) !== null) {
    let lang = (m[1] || "").trim().toLowerCase();
    if (lang === "js" || lang === "node" || lang === "javascript" || lang === "jsx") lang = "javascript";
    else if (lang === "py" || lang === "python" || lang === "python3") lang = "python";
    else if (lang === "html" || lang === "htm" || lang === "html5") lang = "html";
    else continue; // not runnable in-browser — keep looking
    const code = m[2].trim();
    if (!code) continue;
    return { code, language: lang as SandboxLanguage };
  }
  return null;
}
