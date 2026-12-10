"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { classroom, courses } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageLoader, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { CalendarDays, Plus, MapPin, Clock } from "lucide-react";
import type { CalendarEventItem } from "@/lib/types";

const TYPE_STYLES: Record<string, string> = {
  class: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30",
  exam: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30",
  assignment: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  holiday: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  event: "bg-coral-500/10 text-coral-600 dark:text-coral-400 border-coral-500/30",
};

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function CalendarPage() {
  const { user } = useAuth();
  const staff = user?.role === "teacher" || user?.role === "admin" || user?.role === "superadmin";
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const [composerOpen, setComposerOpen] = useState(false);

  const rangeStart = startOfMonth(month);
  const rangeEnd = endOfMonth(month);

  const events = useQuery({
    queryKey: ["classroom-calendar", rangeStart.toISOString()],
    queryFn: () => classroom.calendar({ start: rangeStart.toISOString(), end: rangeEnd.toISOString() }),
  });

  const courseList = useQuery({
    queryKey: ["courses-for-classroom"],
    queryFn: () => courses.list(),
    enabled: staff,
  });

  const createEvent = useMutation({
    mutationFn: (payload: Parameters<typeof classroom.createEvent>[0]) => classroom.createEvent(payload),
    onSuccess: () => {
      setComposerOpen(false);
      queryClient.invalidateQueries({ queryKey: ["classroom-calendar"] });
    },
  });

  const cells = useMemo(() => {
    const first = startOfMonth(month);
    const offset = first.getDay();
    const daysInMonth = endOfMonth(month).getDate();
    const list: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push(new Date(month.getFullYear(), month.getMonth(), day));
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [month]);

  if (events.isLoading) return <PageLoader label="Loading the calendar..." />;
  if (events.error || !events.data) {
    return <ErrorState title="Couldn't load the calendar" description="Check your connection and try again." onRetry={() => events.refetch()} />;
  }

  const all: CalendarEventItem[] = events.data;
  const dayEvents = all.filter((event) => sameDay(new Date(event.starts_at), selected));
  const today = new Date();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-coral-600 dark:text-coral-400">
            {"// "}Timetable, deadlines & exams
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-ink mt-2">
            {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => { const d = new Date(month); d.setMonth(d.getMonth() - 1); setMonth(startOfMonth(d)); }}>
            Previous
          </Button>
          <Button size="sm" variant="outline" onClick={() => { const now = new Date(); setMonth(startOfMonth(now)); setSelected(now); }}>
            Today
          </Button>
          <Button size="sm" variant="outline" onClick={() => { const d = new Date(month); d.setMonth(d.getMonth() + 1); setMonth(startOfMonth(d)); }}>
            Next
          </Button>
          {staff && (
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setComposerOpen((v) => !v)}>
              Add event
            </Button>
          )}
        </div>
      </header>

      {staff && composerOpen && (
        <form
          className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-5 grid sm:grid-cols-2 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const starts = String(form.get("starts_at"));
            createEvent.mutate({
              title: String(form.get("title")),
              starts_at: new Date(starts).toISOString(),
              ends_at: new Date(new Date(starts).getTime() + 60 * 60 * 1000).toISOString(),
              description: String(form.get("description") || "") || undefined,
              event_type: String(form.get("event_type")) as "class" | "exam" | "assignment" | "holiday" | "event",
              course_id: String(form.get("course_id") || "") || undefined,
              location: String(form.get("location") || "") || undefined,
            });
          }}
        >
          <input name="title" required placeholder="Event title" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <input name="starts_at" type="datetime-local" required className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <select name="event_type" defaultValue="class" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink">
            <option value="class">Class</option>
            <option value="exam">Exam</option>
            <option value="assignment">Deadline</option>
            <option value="holiday">Holiday</option>
            <option value="event">Event</option>
          </select>
          <select name="course_id" defaultValue="" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink">
            <option value="">Whole school</option>
            {(courseList.data?.items ?? []).map((course) => (
              <option key={course.id} value={course.id}>{course.title}</option>
            ))}
          </select>
          <input name="location" placeholder="Location (optional)" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <input name="description" placeholder="Notes (optional)" className="rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink" />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm" loading={createEvent.isPending}>Save event</Button>
          </div>
          {createEvent.isError && (
            <p role="alert" className="sm:col-span-2 text-sm text-red-600">
              {(createEvent.error as Error)?.message || "Could not create the event."}
            </p>
          )}
        </form>
      )}

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border dark:border-white/10">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="px-2 py-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-ink-tertiary">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((cell, index) => {
              if (!cell) return <div key={`empty-${index}`} className="min-h-[86px] border-b border-r border-border dark:border-white/10 bg-surface-secondary/40 dark:bg-white/[0.01]" />;
              const eventsForDay = all.filter((event) => sameDay(new Date(event.starts_at), cell));
              const isSelected = sameDay(cell, selected);
              const isToday = sameDay(cell, today);
              return (
                <button
                  key={cell.toISOString()}
                  onClick={() => setSelected(cell)}
                  className={`min-h-[86px] border-b border-r border-border dark:border-white/10 p-1.5 text-left align-top transition-colors ${
                    isSelected ? "bg-coral-500/[0.07] ring-1 ring-inset ring-coral-500/40" : "hover:bg-surface-secondary dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] ${
                    isToday ? "bg-coral-500 text-white" : "text-ink-secondary"
                  }`}>
                    {cell.getDate()}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {eventsForDay.slice(0, 2).map((event) => (
                      <p key={event.id} className={`truncate rounded px-1 py-0.5 text-[10px] border ${TYPE_STYLES[event.event_type] || TYPE_STYLES.event}`}>
                        {event.title}
                      </p>
                    ))}
                    {eventsForDay.length > 2 && (
                      <p className="font-mono text-[9px] text-ink-tertiary px-1">+{eventsForDay.length - 2} more</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4 lg:sticky lg:top-24">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coral-600 dark:text-coral-400 flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {selected.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          {dayEvents.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="Nothing this day" description="Pick another date or add an event." icon={<CalendarDays className="h-7 w-7" />} />
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {dayEvents.map((event) => (
                <li key={event.id} className="rounded-lg border border-border dark:border-white/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide ${TYPE_STYLES[event.event_type] || TYPE_STYLES.event}`}>
                      {event.event_type}
                    </span>
                    <span className="font-mono text-[10px] text-ink-tertiary flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(event.starts_at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-ink mt-2">{event.title}</p>
                  {event.course_title && <p className="text-xs text-ink-tertiary mt-0.5">{event.course_title}</p>}
                  {event.location && (
                    <p className="text-xs text-ink-secondary mt-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {event.location}
                    </p>
                  )}
                  {event.description && <p className="text-xs text-ink-secondary mt-1.5">{event.description}</p>}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 pt-3 border-t border-border dark:border-white/10 flex flex-wrap gap-1.5">
            {Object.keys(TYPE_STYLES).map((type) => (
              <Badge key={type} size="sm" variant="outline" className={TYPE_STYLES[type]}>{type}</Badge>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
