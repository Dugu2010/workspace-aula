"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ai, classroom, learning, revision, users } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Sparkles, X, GripVertical, Flame, Brain, ArrowRight, Send, Loader2 } from "lucide-react";

/**
 * Desktop companion overlay.
 *
 * Loaded by the Electron/Tauri shell (`desktop/`) into a transparent,
 * always-on-top window. It is a normal route in the web app too, so the same
 * component works in the browser and on mobile. It deliberately avoids the
 * app shell and only loads the four numbers it shows.
 */
export default function CompanionPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [open, setOpen] = useState(true);
  const [position, setPosition] = useState({ x: 24, y: 24 });
  const [drag, setDrag] = useState<{ offsetX: number; offsetY: number } | null>(null);
  const [question, setQuestion] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [reply, setReply] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const dashboard = useQuery({
    queryKey: ["companion-dashboard"],
    queryFn: () => users.getDashboard(),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const dueCards = useQuery({
    queryKey: ["companion-due"],
    queryFn: () => revision.getDueFlashcards(),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const unread = useQuery({
    queryKey: ["companion-unread"],
    queryFn: () => classroom.unreadMessages(),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const nextLesson = useQuery({
    queryKey: ["companion-progress"],
    queryFn: () => learning.getCourseProgress("cbse-class-11-accountancy"),
    enabled: isAuthenticated,
    staleTime: 60_000,
    retry: false,
  });

  const ask = useMutation({
    mutationFn: async (text: string) => {
      let id = conversationId;
      if (!id) {
        const conversation = await ai.createConversation({ assistant_type: "tutor", title: "Companion" });
        id = conversation.id;
        setConversationId(id);
      }
      const message = await ai.sendMessage(id, text);
      return message;
    },
    onSuccess: (message) => {
      setReply(message.content);
      setQuestion("");
    },
  });

  const startDrag = useCallback((event: React.PointerEvent) => {
    if (!panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    setDrag({ offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top });
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  }, []);

  useEffect(() => {
    if (!drag) return;
    const move = (event: PointerEvent) => setPosition({ x: event.clientX - drag.offsetX, y: event.clientY - drag.offsetY });
    const up = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [drag]);

  useEffect(() => {
    // The desktop shell hosts this route in a transparent window; the app's
    // global canvas must not paint behind the floating panel.
    const previousBody = document.body.style.background;
    const previousRoot = document.documentElement.style.background;
    document.body.style.background = "transparent";
    document.documentElement.style.background = "transparent";
    setPosition({
      x: Math.max(16, window.innerWidth - 380),
      y: Math.max(16, window.innerHeight - 620),
    });
    return () => {
      document.body.style.background = previousBody;
      document.documentElement.style.background = previousRoot;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (isLoading) return null;
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent p-6">
        <div className="rounded-2xl border border-white/10 bg-[#101014]/95 p-6 text-center text-white max-w-xs">
          <p className="font-display text-lg">DSir Companion</p>
          <p className="mt-1 text-sm text-white/60">Sign in to sync your streak, cards and next lesson.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-lg bg-[#e2664f] px-4 py-2 text-sm font-medium">Sign in</Link>
        </div>
      </div>
    );
  }

  const stats = dashboard.data?.stats;
  const dueCount = dueCards.data?.length ?? 0;
  const unreadCount = unread.data?.unread_count ?? 0;
  const nextHref = nextLesson.data?.next_lesson
    ? `/courses/cbse-class-11-accountancy/learn?lesson=${nextLesson.data.next_lesson.lesson_slug}`
    : "/courses/cbse-class-11-accountancy/learn";

  return (
    <div className="min-h-screen bg-transparent select-none">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-gradient-to-br from-[#f07a5f] to-[#b23c2a] text-white shadow-[0_8px_32px_rgba(226,102,79,0.45)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
          aria-label="Open DSir companion (Alt+K)"
          title="DSir companion · Alt+K"
        >
          <Sparkles className="h-6 w-6" />
          {(dueCount > 0 || unreadCount > 0) && (
            <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-white text-[#b23c2a] text-[10px] font-bold flex items-center justify-center">
              {dueCount + unreadCount}
            </span>
          )}
        </button>
      ) : (
        <div
          ref={panelRef}
          style={{ left: position.x, top: position.y }}
          className="fixed w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-[#0e0e12]/95 text-white shadow-2xl backdrop-blur-xl overflow-hidden"
        >
          <div
            className="flex items-center gap-2 px-3 py-2.5 border-b border-white/10 cursor-grab active:cursor-grabbing bg-white/[0.03]"
            onPointerDown={startDrag}
          >
            <GripVertical className="h-4 w-4 text-white/30" />
            <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-[#f07a5f] to-[#b23c2a] flex items-center justify-center">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold leading-none">DSir Companion</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/40 mt-1">Alt+K · always on top</p>
            </div>
            <button onClick={() => setOpen(false)} className="ml-auto p-1 rounded text-white/40 hover:text-white" aria-label="Close companion">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-white/[0.04] p-2">
                <p className="font-mono text-[9px] uppercase tracking-wide text-white/40 flex items-center gap-1"><Flame className="h-3 w-3" /> Streak</p>
                <p className="font-display text-lg leading-none mt-1">{stats?.current_streak ?? 0}<span className="text-[10px] text-white/40 ml-0.5">d</span></p>
              </div>
              <div className="rounded-lg bg-white/[0.04] p-2">
                <p className="font-mono text-[9px] uppercase tracking-wide text-white/40 flex items-center gap-1"><Brain className="h-3 w-3" /> Due</p>
                <p className="font-display text-lg leading-none mt-1">{dueCount}</p>
              </div>
              <div className="rounded-lg bg-white/[0.04] p-2">
                <p className="font-mono text-[9px] uppercase tracking-wide text-white/40">Messages</p>
                <p className="font-display text-lg leading-none mt-1">{unreadCount}</p>
              </div>
            </div>

            <div className="space-y-1">
              <Link href={nextHref} className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-white/[0.05]">
                <span>Continue learning</span>
                <ArrowRight className="h-3.5 w-3.5 text-white/40" />
              </Link>
              <Link href="/revision" className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-white/[0.05]">
                <span>Review {dueCount > 0 ? `${dueCount} cards` : "flashcards"}</span>
                <ArrowRight className="h-3.5 w-3.5 text-white/40" />
              </Link>
              <Link href="/exams" className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-white/[0.05]">
                <span>Mock examination</span>
                <ArrowRight className="h-3.5 w-3.5 text-white/40" />
              </Link>
              <Link href="/messages" className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-white/[0.05]">
                <span>Open messages</span>
                <ArrowRight className="h-3.5 w-3.5 text-white/40" />
              </Link>
            </div>

            <div className="rounded-lg bg-white/[0.04] p-2.5">
              <p className="font-mono text-[9px] uppercase tracking-wide text-white/40 mb-1">Ask your tutor</p>
              {reply && (
                <p className="text-[11px] leading-relaxed text-white/80 max-h-24 overflow-y-auto mb-2">{reply}</p>
              )}
              <form
                className="flex gap-1.5"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (question.trim() && !ask.isPending) ask.mutate(question.trim());
                }}
              >
                <input
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Explain creditors vs debtors"
                  className="flex-1 min-w-0 rounded-md bg-black/40 border border-white/10 px-2 py-1.5 text-[11px] outline-none placeholder:text-white/25 focus:border-[#e2664f]/60"
                />
                <button
                  type="submit"
                  disabled={ask.isPending}
                  className="rounded-md bg-[#e2664f] px-2 py-1.5 disabled:opacity-50"
                  aria-label="Ask the tutor"
                >
                  {ask.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </button>
              </form>
              {ask.isError && <p className="text-[10px] text-red-300 mt-1">Tutor is unavailable right now.</p>}
            </div>

            <p className="text-center font-mono text-[8px] uppercase tracking-[0.16em] text-white/25">
              {user?.display_name} · L{stats?.current_level ?? 1} · synced
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
