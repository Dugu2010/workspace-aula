"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { classroom, courses } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageLoader, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import type { AssignmentItem, AssignmentSubmissionItem } from "@/lib/types";
import {
  ClipboardList, Clock, CheckCircle2, AlertTriangle, Plus, ChevronDown, ChevronUp,
  Paperclip, CalendarOff, Send, RotateCcw,
} from "lucide-react";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "upcoming", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "submitted", label: "Submitted" },
  { value: "graded", label: "Graded" },
] as const;

function dueLabel(assignment: AssignmentItem) {
  return new Date(assignment.due_at).toLocaleString(undefined, {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

function statusBadge(assignment: AssignmentItem, staff: boolean) {
  if (staff) {
    const submissions = assignment.submissions ?? [];
    if (submissions.length) {
      const graded = submissions.filter((item) => item.status === "graded").length;
      return graded === submissions.length ? (
        <Badge size="sm" variant="success"><CheckCircle2 className="h-3 w-3" /> {submissions.length} graded</Badge>
      ) : (
        <Badge size="sm" variant="info"><Send className="h-3 w-3" /> {graded}/{submissions.length} graded</Badge>
      );
    }
    if (assignment.is_overdue) {
      return <Badge size="sm" variant="danger"><AlertTriangle className="h-3 w-3" /> Overdue</Badge>;
    }
    return <Badge size="sm" variant="outline">Open</Badge>;
  }
  if (assignment.my_submission?.status === "returned") {
    return <Badge size="sm" variant="warning"><RotateCcw className="h-3 w-3" /> Resubmission open</Badge>;
  }
  if (assignment.my_submission?.status === "graded") {
    return <Badge size="sm" variant="success"><CheckCircle2 className="h-3 w-3" /> {assignment.my_submission.score}/{assignment.max_points}</Badge>;
  }
  if (assignment.my_submission) {
    return <Badge size="sm" variant="info"><Send className="h-3 w-3" /> Submitted</Badge>;
  }
  if (assignment.is_overdue) {
    return <Badge size="sm" variant="danger"><AlertTriangle className="h-3 w-3" /> Overdue</Badge>;
  }
  return <Badge size="sm" variant="outline">Open</Badge>;
}

function GradeRow({ submission, maxPoints }: { submission: AssignmentSubmissionItem; maxPoints: number }) {
  const queryClient = useQueryClient();
  const [score, setScore] = useState(submission.score ?? 0);
  const [feedback, setFeedback] = useState(submission.feedback ?? "");
  const grade = useMutation({
    mutationFn: () => classroom.gradeSubmission(submission.id, { score: Number(score), feedback: feedback || undefined }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["classroom-assignments"] }),
  });
  const reopen = useMutation({
    mutationFn: () => classroom.grantResubmission(submission.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["classroom-assignments"] }),
  });

  return (
    <div className="rounded-lg border border-border dark:border-white/10 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-ink">{submission.student_name || "Student"}</p>
          {submission.status === "returned" && (
            <Badge size="sm" variant="warning"><RotateCcw className="h-3 w-3" /> Resubmission open</Badge>
          )}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary">
          {new Date(submission.submitted_at).toLocaleDateString()} {submission.is_late ? "· late" : ""}
        </span>
      </div>
      {submission.content && <p className="text-sm text-ink-secondary whitespace-pre-line">{submission.content}</p>}
      {submission.attachment_url && (
        <a href={submission.attachment_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-coral-600 dark:text-coral-400 hover:underline">
          <Paperclip className="h-3 w-3" /> Attachment
        </a>
      )}
      <div className="flex flex-wrap items-end gap-2 pt-1">
        <label className="text-xs text-ink-tertiary">
          Score / {maxPoints}
          <input
            type="number"
            min={0}
            max={maxPoints}
            value={score}
            onChange={(e) => setScore(Number(e.target.value))}
            className="mt-1 block w-24 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-2 py-1.5 text-sm text-ink"
          />
        </label>
        <label className="flex-1 text-xs text-ink-tertiary min-w-[180px]">
          Feedback
          <input
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="What was strong, what to fix"
            className="mt-1 block w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-2 py-1.5 text-sm text-ink"
          />
        </label>
        <Button size="sm" onClick={() => grade.mutate()} loading={grade.isPending} disabled={submission.status === "graded" && score === submission.score && feedback === (submission.feedback ?? "")}>
          {submission.status === "graded" ? "Update grade" : "Grade"}
        </Button>
        {submission.status === "graded" && (
          <Button size="sm" variant="outline" onClick={() => reopen.mutate()} loading={reopen.isPending}>
            Allow resubmission
          </Button>
        )}
      </div>
      {grade.isError && <p role="alert" className="text-xs text-red-600">{(grade.error as Error)?.message}</p>}
      {reopen.isError && <p role="alert" className="text-xs text-red-600">{(reopen.error as Error)?.message}</p>}
    </div>
  );
}

function AttendancePanel({ staff }: { staff: boolean }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ from: "", to: "", reason: "" });

  const absences = useQuery({
    queryKey: ["classroom-absences", staff ? "review" : "mine"],
    queryFn: () => classroom.absences(staff ? "review" : "mine"),
  });

  const create = useMutation({
    mutationFn: () => classroom.createAbsence({ date_from: form.from, date_to: form.to || form.from, reason: form.reason }),
    onSuccess: () => {
      setForm({ from: "", to: "", reason: "" });
      queryClient.invalidateQueries({ queryKey: ["classroom-absences"] });
    },
  });

  const review = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "approved" | "rejected" }) =>
      classroom.reviewAbsence(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["classroom-absences"] }),
  });

  return (
    <div className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-600 dark:text-coral-400 flex items-center gap-1.5">
        <CalendarOff className="h-3.5 w-3.5" /> {staff ? "Absence reports" : "Attendance"}
      </p>

      {staff ? (
        <div className="mt-3 space-y-2">
          {absences.data?.length ? absences.data.map((report) => (
            <div key={report.id} className="rounded-lg border border-border dark:border-white/10 p-2.5">
              <p className="text-sm text-ink">{report.student_name}</p>
              <p className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary">
                {report.date_from} → {report.date_to}
              </p>
              <p className="text-xs text-ink-secondary mt-1">{report.reason}</p>
              <div className="flex gap-2 mt-2">
                <Button size="sm" onClick={() => review.mutate({ id: report.id, status: "approved" })} loading={review.isPending}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => review.mutate({ id: report.id, status: "rejected" })}>Reject</Button>
              </div>
            </div>
          )) : <p className="text-xs text-ink-tertiary">No pending reports.</p>}
        </div>
      ) : (
        <>
          <form
            className="mt-3 space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (form.from && form.reason.trim().length >= 3) create.mutate();
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-ink-tertiary">
                From
                <input type="date" required value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-2 py-1.5 text-sm text-ink" />
              </label>
              <label className="text-[11px] text-ink-tertiary">
                To
                <input type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-2 py-1.5 text-sm text-ink" />
              </label>
            </div>
            <textarea
              required
              rows={2}
              placeholder="Reason"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-2 py-1.5 text-sm text-ink"
            />
            <Button type="submit" size="sm" loading={create.isPending} className="w-full">Report absence</Button>
            {create.isError && <p role="alert" className="text-xs text-red-600">{(create.error as Error)?.message}</p>}
          </form>
          <div className="mt-3 space-y-1.5">
            {(absences.data ?? []).slice(0, 4).map((report) => (
              <div key={report.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-tertiary">{report.date_from} → {report.date_to}</span>
                <Badge size="sm" variant={report.status === "approved" ? "success" : report.status === "rejected" ? "danger" : "warning"}>
                  {report.status}
                </Badge>
              </div>
            ))}
            {absences.data?.length === 0 && <p className="text-xs text-ink-tertiary">No absence reports.</p>}
          </div>
        </>
      )}
    </div>
  );
}

export default function AssignmentsPage() {
  const { user } = useAuth();
  const staff = user?.role === "teacher" || user?.role === "admin" || user?.role === "superadmin";
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState({ content: "", attachment: "" });

  const assignments = useQuery({
    queryKey: ["classroom-assignments", filter],
    queryFn: () => classroom.assignments({ status: filter }),
  });

  const courseList = useQuery({
    queryKey: ["courses-for-classroom"],
    queryFn: () => courses.list(),
    enabled: staff,
  });

  const submit = useMutation({
    mutationFn: (assignmentId: string) =>
      classroom.submitAssignment(assignmentId, {
        content: draft.content || undefined,
        attachment_url: draft.attachment || undefined,
      }),
    onSuccess: () => {
      setDraft({ content: "", attachment: "" });
      setExpanded(null);
      queryClient.invalidateQueries({ queryKey: ["classroom-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["classroom-upcoming"] });
    },
  });

  const createAssignment = useMutation({
    mutationFn: (payload: Parameters<typeof classroom.createAssignment>[0]) => classroom.createAssignment(payload),
    onSuccess: () => {
      setComposerOpen(false);
      queryClient.invalidateQueries({ queryKey: ["classroom-assignments"] });
    },
  });

  if (assignments.isLoading) return <PageLoader label="Loading assignments..." />;
  if (assignments.error || !assignments.data) {
    return <ErrorState title="Couldn't load assignments" description="Check your connection and try again." onRetry={() => assignments.refetch()} />;
  }

  const items = assignments.data.items;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-coral-600 dark:text-coral-400">
            {"// "}Hand-ins, feedback & attendance
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink mt-2">
            Assignments
          </h1>
          <p className="text-sm text-ink-secondary mt-1">Submit before the deadline; your teacher&apos;s feedback appears here.</p>
        </div>
        {staff && (
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setComposerOpen((v) => !v)}>
            New assignment
          </Button>
        )}
      </header>

      {staff && composerOpen && (
        <form
          className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-5 grid sm:grid-cols-2 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            createAssignment.mutate({
              course_id: String(form.get("course_id")),
              title: String(form.get("title")),
              instructions: String(form.get("instructions")),
              due_at: new Date(String(form.get("due_at"))).toISOString(),
              max_points: Number(form.get("max_points") || 100),
              allow_late: form.get("allow_late") === "on",
            });
          }}
        >
          <select name="course_id" required className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink">
            <option value="">Choose a course</option>
            {(courseList.data?.items ?? []).map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
          <input name="title" required placeholder="Assignment title" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <textarea name="instructions" required rows={3} placeholder="What the learner must do" className="sm:col-span-2 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <label className="text-xs text-ink-tertiary">
            Due
            <input name="due_at" type="datetime-local" required className="mt-1 block w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          </label>
          <label className="text-xs text-ink-tertiary">
            Maximum points
            <input name="max_points" type="number" min={1} max={1000} defaultValue={20} className="mt-1 block w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          </label>
          <label className="flex items-center gap-2 text-xs text-ink-secondary">
            <input type="checkbox" name="allow_late" defaultChecked /> Accept late submissions
          </label>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm" loading={createAssignment.isPending}>Publish assignment</Button>
          </div>
          {createAssignment.isError && (
            <p role="alert" className="sm:col-span-2 text-sm text-red-600">{(createAssignment.error as Error)?.message}</p>
          )}
        </form>
      )}

      <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((entry) => (
              <button
                key={entry.value}
                onClick={() => setFilter(entry.value)}
                className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] border transition-colors ${
                  filter === entry.value
                    ? "border-coral-500/50 bg-coral-500/10 text-coral-600 dark:text-coral-400"
                    : "border-border dark:border-white/10 text-ink-tertiary hover:text-ink"
                }`}
              >
                {entry.label}
              </button>
            ))}
            <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary">
              {items.length} shown
            </span>
          </div>

          {items.length === 0 ? (
            <EmptyState title="No assignments here" description="Try another filter or check back later." icon={<ClipboardList className="h-8 w-8" />} />
          ) : (
            items.map((assignment) => {
              const isOpen = expanded === assignment.id;
              return (
                <article key={assignment.id} className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 overflow-hidden">
                  <button
                    className="w-full text-left p-5"
                    onClick={() => {
                      setExpanded(isOpen ? null : assignment.id);
                      setDraft({ content: assignment.my_submission?.content ?? "", attachment: assignment.my_submission?.attachment_url ?? "" });
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {statusBadge(assignment, staff)}
                      {assignment.course_title && (
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary">{assignment.course_title}</span>
                      )}
                      <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {dueLabel(assignment)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-2">
                      <h2 className="font-display text-lg font-medium text-ink">{assignment.title}</h2>
                      {isOpen ? <ChevronUp className="h-4 w-4 text-ink-tertiary flex-shrink-0" /> : <ChevronDown className="h-4 w-4 text-ink-tertiary flex-shrink-0" />}
                    </div>
                    <p className="text-sm text-ink-secondary mt-1 line-clamp-2">{assignment.instructions}</p>
                  </button>

                  {isOpen && (
                    <div className="border-t border-border dark:border-white/10 bg-surface-secondary/60 dark:bg-white/[0.02] p-5 space-y-4">
                      <p className="text-sm text-ink-secondary whitespace-pre-line">{assignment.instructions}</p>

                      {assignment.my_submission ? (
                        <div className="rounded-lg border border-border dark:border-white/10 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-ink">Your submission</p>
                            {(assignment.my_submission.status === "graded" || assignment.my_submission.status === "returned") && (
                              <Badge size="sm" variant={assignment.my_submission.status === "returned" ? "warning" : "success"}>
                                {assignment.my_submission.score}/{assignment.max_points}
                              </Badge>
                            )}
                          </div>
                          {assignment.my_submission.content && <p className="text-sm text-ink-secondary mt-1 whitespace-pre-line">{assignment.my_submission.content}</p>}
                          {assignment.my_submission.feedback && (
                            <p className="mt-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-2.5 text-sm text-ink">
                              <span className="font-mono text-[10px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400 block mb-1">Teacher feedback</span>
                              {assignment.my_submission.feedback}
                            </p>
                          )}
                        </div>
                      ) : !staff ? (
                        <p className="text-sm text-ink-tertiary">Nothing submitted yet.</p>
                      ) : null}

                      {!staff && assignment.my_submission?.status !== "graded" && (
                        <form
                          className="space-y-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (draft.content.trim() || draft.attachment.trim()) submit.mutate(assignment.id);
                          }}
                        >
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-tertiary">
                            {assignment.my_submission ? "Resubmit" : "Submit"}
                          </p>
                          <textarea
                            rows={4}
                            value={draft.content}
                            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                            placeholder="Write your answer, working and final figures"
                            className="w-full rounded-lg border border-border dark:border-white/10 bg-surface dark:bg-night-600 px-3 py-2 text-sm text-ink"
                          />
                          <input
                            value={draft.attachment}
                            onChange={(e) => setDraft({ ...draft, attachment: e.target.value })}
                            placeholder="Attachment link (optional)"
                            className="w-full rounded-lg border border-border dark:border-white/10 bg-surface dark:bg-night-600 px-3 py-2 text-sm text-ink"
                          />
                          {assignment.is_overdue && !assignment.allow_late && (
                            <p className="text-xs text-red-600">The deadline has passed and late submissions are closed.</p>
                          )}
                          <Button type="submit" size="sm" loading={submit.isPending}>Submit assignment</Button>
                          {submit.isError && <p role="alert" className="text-xs text-red-600">{(submit.error as Error)?.message}</p>}
                        </form>
                      )}

                      {staff && (
                        <div className="space-y-2">
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-tertiary">
                            Submissions · {assignment.submission_count}
                          </p>
                          {assignment.submissions.length === 0 ? (
                            <p className="text-xs text-ink-tertiary">No submissions yet.</p>
                          ) : (
                            assignment.submissions.map((submission) => (
                              <GradeRow key={submission.id} submission={submission} maxPoints={assignment.max_points} />
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <AttendancePanel staff={staff} />
          <div className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-600 dark:text-coral-400">Submission rules</p>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-secondary">
              <li>• Resubmission replaces your earlier attempt until it is graded.</li>
              <li>• A graded hand-in is locked until your teacher reopens it for a resubmission.</li>
              <li>• Late work is accepted only if the teacher allowed it.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
