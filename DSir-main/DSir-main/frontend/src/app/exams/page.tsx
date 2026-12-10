"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { quizzes } from "@/lib/api";
import { PageLoader, EmptyState, ErrorState } from "@/components/ui/States";
import { Badge } from "@/components/ui/Badge";
import type { QuizListItem } from "@/lib/types";
import { Timer, ListChecks, Target, Repeat, ArrowRight, GraduationCap } from "lucide-react";

export default function ExamsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["mock-exams"],
    queryFn: () => quizzes.list({ kind: "mock_exam" }),
  });

  if (isLoading) return <PageLoader label="Loading mock papers..." />;
  if (error || !data) {
    return <ErrorState title="Couldn't load mock exams" description="Check your connection and try again." onRetry={() => refetch()} />;
  }

  const papers: QuizListItem[] = data.items;
  const totalQuestions = papers.reduce((sum, paper) => sum + paper.question_count, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="relative overflow-hidden rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/60 to-transparent" aria-hidden="true" />
        <div className="p-6 md:p-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-red-600 dark:text-red-400">
            {"// "}Exam hall · timed practice
          </p>
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight leading-[1.08] text-ink mt-3">
            Mock{" "}
            <span className="italic text-red-600 dark:text-red-400">examinations.</span>
          </h1>
          <p className="text-ink-secondary mt-3 max-w-2xl">
            Full papers built from the authored question bank, with the same clock, attempt limits and
            auto-graded review as a real sitting. Review every explanation afterwards.
          </p>
        </div>
        {papers.length > 0 && (
          <div className="grid grid-cols-3 gap-px bg-border dark:bg-white/10 border-t border-border dark:border-white/10">
            {[
              { label: "Papers", value: papers.length },
              { label: "Questions", value: totalQuestions },
              { label: "Longest sitting", value: `${Math.max(...papers.map((p) => p.time_limit_minutes ?? 0))} min` },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface dark:bg-night-500 px-5 py-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-tertiary">{stat.label}</p>
                <p className="font-display text-2xl font-medium text-ink mt-1 tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>
        )}
      </header>

      {papers.length === 0 ? (
        <EmptyState
          title="No mock papers yet"
          description="Seed the accountancy course and classroom layer to publish half-yearly, annual and pre-board papers."
          icon={<GraduationCap className="h-8 w-8" />}
        />
      ) : (
        <section className="space-y-4">
          {papers.map((paper) => (
            <article key={paper.id} className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge size="sm" variant="danger">Mock exam</Badge>
                {paper.course_title && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary">{paper.course_title}</span>
                )}
                <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary">
                  Pass {paper.passing_score}%
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-medium text-ink mt-2 leading-snug">{paper.title}</h2>
              {paper.description && <p className="text-sm text-ink-secondary mt-1.5">{paper.description}</p>}

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary flex items-center gap-1"><Timer className="h-3 w-3" /> Duration</dt>
                  <dd className="text-sm text-ink mt-0.5">{paper.time_limit_minutes ? `${paper.time_limit_minutes} min` : "Untimed"}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary flex items-center gap-1"><ListChecks className="h-3 w-3" /> Items</dt>
                  <dd className="text-sm text-ink mt-0.5">{paper.question_count} questions</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary flex items-center gap-1"><Repeat className="h-3 w-3" /> Attempts</dt>
                  <dd className="text-sm text-ink mt-0.5">{paper.max_attempts ? `${paper.max_attempts} total` : "Unlimited"}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary flex items-center gap-1"><Target className="h-3 w-3" /> Marking</dt>
                  <dd className="text-sm text-ink mt-0.5">Auto-graded</dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg border border-border dark:border-white/10 bg-surface-secondary/60 dark:bg-white/[0.02] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-tertiary mb-1">Instructions</p>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {paper.instructions ||
                    "The clock starts when you begin. The paper submits automatically at the limit; you can review explanations after submitting."}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-tertiary">
                  Practical working is practised in the <Link href="/practice" className="text-coral-600 dark:text-coral-400 hover:underline">exercise workspace</Link>.
                </p>
                <Link
                  href={`/quizzes/${paper.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
                >
                  Enter exam hall <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-ink-tertiary">
            Also available: <Link href="/quizzes" className="text-coral-600 dark:text-coral-400 hover:underline">module quizzes</Link>
          </p>
        </section>
      )}
    </div>
  );
}
