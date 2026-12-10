"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { classroom, courses } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageLoader, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  Library, Search, FileText, Link2, StickyNote, Video, Database, Plus, ExternalLink,
} from "lucide-react";
import type { LibraryResourceItem } from "@/lib/types";

const TYPE_META: Record<string, { icon: React.ElementType; label: string; className: string }> = {
  link: { icon: Link2, label: "Link", className: "text-sky-600 dark:text-sky-400 border-sky-500/30 bg-sky-500/10" },
  pdf: { icon: FileText, label: "PDF", className: "text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/10" },
  note: { icon: StickyNote, label: "Note", className: "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10" },
  video: { icon: Video, label: "Video", className: "text-violet-600 dark:text-violet-400 border-violet-500/30 bg-violet-500/10" },
  dataset: { icon: Database, label: "Dataset", className: "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10" },
};

const TYPES = ["all", "link", "pdf", "note", "video", "dataset"] as const;

export default function LibraryPage() {
  const { user } = useAuth();
  const staff = user?.role === "teacher" || user?.role === "admin" || user?.role === "superadmin";
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [type, setType] = useState<string>("all");
  const [composerOpen, setComposerOpen] = useState(false);

  const resources = useQuery({
    queryKey: ["classroom-resources", term, type],
    queryFn: () => classroom.resources({ q: term, resource_type: type === "all" ? undefined : type }),
  });

  const courseList = useQuery({
    queryKey: ["courses-for-classroom"],
    queryFn: () => courses.list(),
    enabled: staff,
  });

  const create = useMutation({
    mutationFn: (payload: Parameters<typeof classroom.createResource>[0]) => classroom.createResource(payload),
    onSuccess: () => {
      setComposerOpen(false);
      queryClient.invalidateQueries({ queryKey: ["classroom-resources"] });
    },
  });

  if (resources.isLoading) return <PageLoader label="Opening the library..." />;
  if (resources.error || !resources.data) {
    return <ErrorState title="Couldn't load the library" description="Check your connection and try again." onRetry={() => resources.refetch()} />;
  }

  const items = resources.data.items;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-coral-600 dark:text-coral-400">
            {"// "}Shared resources
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink mt-2">Library</h1>
          <p className="text-sm text-ink-secondary mt-1">Textbooks, formula sheets, datasets and project rubrics from your classes.</p>
        </div>
        {staff && (
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setComposerOpen((v) => !v)}>
            Add resource
          </Button>
        )}
      </header>

      {staff && composerOpen && (
        <form
          className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-5 grid sm:grid-cols-2 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            create.mutate({
              title: String(form.get("title")),
              description: String(form.get("description") || "") || undefined,
              resource_type: String(form.get("resource_type")) as "link" | "pdf" | "note" | "video" | "dataset",
              course_id: String(form.get("course_id") || "") || undefined,
              url: String(form.get("url") || "") || undefined,
              content: String(form.get("content") || "") || undefined,
              tags: String(form.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean),
            });
          }}
        >
          <input name="title" required placeholder="Title" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <select name="resource_type" defaultValue="link" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink">
            <option value="link">Link</option>
            <option value="pdf">PDF</option>
            <option value="note">Note</option>
            <option value="video">Video</option>
            <option value="dataset">Dataset</option>
          </select>
          <input name="description" placeholder="Short description" className="sm:col-span-2 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <select name="course_id" defaultValue="" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink">
            <option value="">Whole school</option>
            {(courseList.data?.items ?? []).map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
          <input name="tags" placeholder="Tags, comma separated" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <input name="url" placeholder="URL (for link / pdf / video)" className="sm:col-span-2 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <textarea name="content" rows={3} placeholder="Note body or dataset preview" className="sm:col-span-2 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm" loading={create.isPending}>Save resource</Button>
          </div>
          {create.isError && <p role="alert" className="sm:col-span-2 text-sm text-red-600">{(create.error as Error)?.message}</p>}
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <form
          className="flex-1 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setTerm(search.trim());
          }}
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search titles and descriptions"
            className="flex-1 rounded-lg border border-border dark:border-white/10 bg-surface dark:bg-night-500 px-3 py-2 text-sm text-ink"
          />
          <Button type="submit" size="sm" variant="outline" aria-label="Search library">
            <Search className="h-4 w-4" />
          </Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((entry) => (
            <button
              key={entry}
              onClick={() => setType(entry)}
              className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] border transition-colors ${
                type === entry
                  ? "border-coral-500/50 bg-coral-500/10 text-coral-600 dark:text-coral-400"
                  : "border-border dark:border-white/10 text-ink-tertiary hover:text-ink"
              }`}
            >
              {entry}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No resources found" description="Try a broader search or another type." icon={<Library className="h-8 w-8" />} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((resource: LibraryResourceItem) => {
            const meta = TYPE_META[resource.resource_type] ?? TYPE_META.link;
            const Icon = meta.icon;
            return (
              <article key={resource.id} className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide ${meta.className}`}>
                    <Icon className="h-3 w-3" /> {meta.label}
                  </span>
                  {resource.course_title && (
                    <span className="font-mono text-[9px] uppercase tracking-wide text-ink-tertiary truncate max-w-[55%]">{resource.course_title}</span>
                  )}
                </div>
                <h2 className="font-display text-lg font-medium text-ink mt-2 leading-snug">{resource.title}</h2>
                {resource.description && <p className="text-sm text-ink-secondary mt-1 line-clamp-3">{resource.description}</p>}
                {resource.content && resource.resource_type !== "link" && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-wide text-coral-600 dark:text-coral-400">Preview</summary>
                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-surface-secondary dark:bg-night-600 p-2.5 text-xs text-ink-secondary">{resource.content}</pre>
                  </details>
                )}
                <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {resource.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} size="sm" variant="outline">{tag}</Badge>
                    ))}
                  </div>
                  {resource.url && (
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wide text-coral-600 dark:text-coral-400 hover:underline flex-shrink-0"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
