"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { classroom, courses } from "@/lib/api";
import { PageLoader, EmptyState, ErrorState } from "@/components/ui/States";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { FeedPost } from "@/lib/types";
import {
  Megaphone, Pin, Heart, MessageCircle, Plus, ChevronDown, ChevronUp,
  CalendarClock, ClipboardList, Send, ArrowRight,
} from "lucide-react";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function ClassroomPage() {
  const { user } = useAuth();
  const staff = user?.role === "teacher" || user?.role === "admin" || user?.role === "superadmin";
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<"all" | "school" | "course">("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [openPostId, setOpenPostId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const feed = useQuery({
    queryKey: ["classroom-feed", filter],
    queryFn: () => classroom.feed(filter === "all" ? {} : { scope: filter }),
  });

  const courseList = useQuery({
    queryKey: ["courses-for-classroom"],
    queryFn: () => courses.list(),
    enabled: staff,
  });

  const openPost = useQuery({
    queryKey: ["classroom-post", openPostId],
    queryFn: () => classroom.getPost(openPostId!),
    enabled: !!openPostId,
  });

  const deadlineQuery = useQuery({
    queryKey: ["classroom-upcoming"],
    queryFn: () => classroom.assignments({ status: "upcoming" }),
  });

  const eventQuery = useQuery({
    queryKey: ["classroom-calendar-side"],
    queryFn: () => classroom.calendar(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["classroom-feed"] });
    if (openPostId) queryClient.invalidateQueries({ queryKey: ["classroom-post", openPostId] });
  };

  const createPost = useMutation({
    mutationFn: (payload: {
      body: string;
      title?: string;
      scope: "course" | "school";
      course_id?: string;
      is_pinned?: boolean;
    }) => classroom.createPost(payload),
    onSuccess: () => {
      setComposerOpen(false);
      invalidate();
    },
  });

  const react = useMutation({
    mutationFn: (post: FeedPost) => classroom.react(post.id),
    onSuccess: invalidate,
  });

  const comment = useMutation({
    mutationFn: (postId: string) => classroom.comment(postId, draft),
    onSuccess: () => {
      setDraft("");
      invalidate();
    },
  });

  if (feed.isLoading) return <PageLoader label="Opening the class feed..." />;
  if (feed.error || !feed.data) {
    return (
      <ErrorState
        title="Couldn't load the feed"
        description="Check your connection and try again."
        onRetry={() => feed.refetch()}
      />
    );
  }

  const posts = feed.data.items;
  const upcoming = deadlineQuery.data?.items ?? [];
  const nextEvents = (eventQuery.data ?? []).slice(0, 4);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="relative overflow-hidden rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-coral-500/60 to-transparent" aria-hidden="true" />
        <div className="p-6 md:p-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-coral-600 dark:text-coral-400">
              {"// "}Class feed
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink mt-2">
              Everything the class{" "}
              <span className="italic text-coral-600 dark:text-coral-400">needs today.</span>
            </h1>
            <p className="text-sm text-ink-secondary mt-2 max-w-xl">
              Announcements, questions and hand-ins in one stream — filtered to your enrolled classes.
            </p>
          </div>
          {staff && (
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setComposerOpen((v) => !v)}>
              New announcement
            </Button>
          )}
        </div>
      </header>

      {staff && composerOpen && (
        <form
          className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-5 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const scope = form.get("scope") as "course" | "school";
            const courseId = String(form.get("course_id") || "");
            createPost.mutate({
              title: String(form.get("title") || "") || undefined,
              body: String(form.get("body") || ""),
              scope,
              course_id: scope === "course" ? courseId : undefined,
              is_pinned: form.get("is_pinned") === "on",
            });
          }}
        >
          <div className="grid sm:grid-cols-[1fr_180px] gap-3">
            <input
              name="title"
              maxLength={255}
              placeholder="Headline (optional)"
              className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink"
            />
            <select
              name="scope"
              defaultValue="course"
              className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink"
            >
              <option value="course">One class</option>
              <option value="school">Whole school</option>
            </select>
          </div>
          <select
            name="course_id"
            className="w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink"
            defaultValue=""
          >
            <option value="">Choose a course (for class posts)</option>
            {(courseList.data?.items ?? []).map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
          <textarea
            name="body"
            required
            minLength={1}
            rows={4}
            placeholder="What does the class need to know?"
            className="w-full rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-ink-secondary">
              <input type="checkbox" name="is_pinned" /> Pin to top
            </label>
            <Button type="submit" size="sm" loading={createPost.isPending}>Publish</Button>
          </div>
          {createPost.isError && (
            <p role="alert" className="text-sm text-red-600">
              {(createPost.error as Error)?.message || "Could not publish this announcement."}
            </p>
          )}
        </form>
      )}

      <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            {(["all", "course", "school"] as const).map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] border transition-colors ${
                  filter === value
                    ? "border-coral-500/50 bg-coral-500/10 text-coral-600 dark:text-coral-400"
                    : "border-border dark:border-white/10 text-ink-tertiary hover:text-ink"
                }`}
              >
                {value === "all" ? "Everything" : value === "course" ? "My classes" : "School"}
              </button>
            ))}
            <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary">
              {posts.length} posts
            </span>
          </div>

          {posts.length === 0 ? (
            <EmptyState
              title="Nothing posted yet"
              description="Announcements from your teachers will appear here."
              icon={<Megaphone className="h-8 w-8" />}
            />
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                className={`rounded-xl border bg-surface dark:bg-night-500 overflow-hidden ${
                  post.is_pinned ? "border-coral-500/30" : "border-border dark:border-white/10"
                }`}
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 flex-shrink-0 rounded-full bg-coral-500/10 border border-coral-500/30 flex items-center justify-center text-coral-500 text-sm font-semibold">
                        {post.author_name?.[0]?.toUpperCase() || "T"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{post.author_name}</p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary mt-0.5">
                          {post.course_title || "Whole school"} · {timeAgo(post.created_at)}
                        </p>
                      </div>
                    </div>
                    {post.is_pinned && (
                      <Badge size="sm" variant="coral" className="gap-1"><Pin className="h-3 w-3" /> Pinned</Badge>
                    )}
                  </div>

                  {post.title && (
                    <h2 className="font-display text-xl font-medium text-ink mt-4 leading-snug">{post.title}</h2>
                  )}
                  <p className="text-sm text-ink-secondary mt-2 whitespace-pre-line leading-relaxed">{post.body}</p>
                  {post.attachment_url && (
                    <a
                      href={post.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 mt-3 text-sm text-coral-600 dark:text-coral-400 hover:underline"
                    >
                      Open attachment <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <div className="flex items-center gap-1 mt-4 pt-4 border-t border-border dark:border-white/10">
                    <button
                      onClick={() => react.mutate(post)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                        post.reacted ? "text-coral-600 dark:text-coral-400 bg-coral-500/10" : "text-ink-tertiary hover:text-ink"
                      }`}
                      aria-pressed={post.reacted}
                    >
                      <Heart className={`h-3.5 w-3.5 ${post.reacted ? "fill-current" : ""}`} /> {post.reaction_count}
                    </button>
                    <button
                      onClick={() => {
                        setOpenPostId(openPostId === post.id ? null : post.id);
                        setDraft("");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-ink-tertiary hover:text-ink transition-colors"
                      aria-expanded={openPostId === post.id}
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> {post.comment_count}
                      {openPostId === post.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </button>
                  </div>
                </div>

                {openPostId === post.id && (
                  <div className="border-t border-border dark:border-white/10 bg-surface-secondary/60 dark:bg-white/[0.02] p-5 space-y-3">
                    {openPost.isLoading && <p className="text-xs text-ink-tertiary">Loading replies…</p>}
                    {(openPost.data?.comments ?? []).map((reply) => (
                      <div key={reply.id} className="flex gap-2.5">
                        <div className="h-7 w-7 flex-shrink-0 rounded-full bg-surface-tertiary dark:bg-white/10 flex items-center justify-center text-[11px] font-semibold text-ink-secondary">
                          {reply.author_name?.[0]?.toUpperCase() || "S"}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ink">{reply.author_name}</p>
                          <p className="text-sm text-ink-secondary whitespace-pre-line">{reply.body}</p>
                        </div>
                      </div>
                    ))}
                    <form
                      className="flex gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        if (draft.trim()) comment.mutate(post.id);
                      }}
                    >
                      <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Reply to the class…"
                        className="flex-1 rounded-lg border border-border dark:border-white/10 bg-surface dark:bg-night-600 px-3 py-2 text-sm text-ink"
                      />
                      <Button type="submit" size="sm" loading={comment.isPending} aria-label="Send reply">
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                  </div>
                )}
              </article>
            ))
          )}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-600 dark:text-coral-400 flex items-center gap-1.5">
                <ClipboardList className="h-3.5 w-3.5" /> Due next
              </p>
              <Link href="/assignments" className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary hover:text-ink">
                All
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-xs text-ink-tertiary">No open hand-ins.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.slice(0, 4).map((assignment) => (
                  <li key={assignment.id}>
                    <Link href="/assignments" className="group block">
                      <p className="text-sm text-ink group-hover:text-coral-600 dark:group-hover:text-coral-400 line-clamp-2">
                        {assignment.title}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary mt-1">
                        {new Date(assignment.due_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                        {assignment.is_overdue ? " · overdue" : ""}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-600 dark:text-coral-400 flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" /> Schedule
              </p>
              <Link href="/calendar" className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary hover:text-ink">
                Calendar
              </Link>
            </div>
            {nextEvents.length === 0 ? (
              <p className="text-xs text-ink-tertiary">Nothing scheduled.</p>
            ) : (
              <ul className="space-y-3">
                {nextEvents.map((event) => (
                  <li key={event.id}>
                    <p className="text-sm text-ink line-clamp-2">{event.title}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary mt-1">
                      {new Date(event.starts_at).toLocaleString(undefined, {
                        day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/messages"
            className="flex items-center justify-between rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4 hover:border-coral-500/40 transition-colors"
          >
            <span className="text-sm text-ink flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-coral-500" /> Messages
            </span>
            <ArrowRight className="h-4 w-4 text-ink-tertiary" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
