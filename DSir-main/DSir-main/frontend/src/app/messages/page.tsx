"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { classroom } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageLoader, ErrorState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MessageSquare, Send, Plus, Search, ArrowLeft, Users } from "lucide-react";

export default function MessagesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const threads = useQuery({
    queryKey: ["classroom-threads"],
    queryFn: () => classroom.threads(),
    refetchInterval: 30000,
  });

  const messages = useQuery({
    queryKey: ["classroom-messages", activeId],
    queryFn: () => classroom.messages(activeId!),
    enabled: !!activeId,
  });

  const people = useQuery({
    queryKey: ["classroom-people", searchTerm],
    queryFn: () => classroom.people(searchTerm),
    enabled: composerOpen,
  });

  const createThread = useMutation({
    mutationFn: (personId: string) => classroom.createThread({ participant_ids: [personId] }),
    onSuccess: (thread) => {
      setComposerOpen(false);
      setSearch("");
      queryClient.invalidateQueries({ queryKey: ["classroom-threads"] });
      setActiveId(thread.id);
    },
  });

  const send = useMutation({
    mutationFn: (body: string) => classroom.sendMessage(activeId!, body),
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey: ["classroom-messages", activeId] });
      queryClient.invalidateQueries({ queryKey: ["classroom-threads"] });
    },
  });

  useEffect(() => {
    // Scroll the conversation pane only; scrollIntoView would move the whole
    // page and hide the thread list and conversation header.
    const pane = listRef.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  }, [messages.data?.length]);

  // Open the newest conversation by default on a wide screen.
  useEffect(() => {
    if (!activeId && threads.data?.items.length) setActiveId(threads.data.items[0].id);
  }, [activeId, threads.data]);

  if (threads.isLoading) return <PageLoader label="Loading conversations..." />;
  if (threads.error || !threads.data) {
    return (
      <ErrorState
        title="Couldn't load messages"
        description="Check your connection and try again."
        onRetry={() => threads.refetch()}
      />
    );
  }

  const list = threads.data.items;
  const active = list.find((t) => t.id === activeId) ?? null;

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-coral-600 dark:text-coral-400">
            {"// "}Direct & group messages
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight text-ink mt-1">Conversations</h1>
        </div>
        <Button size="sm" variant="outline" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setComposerOpen((v) => !v)}>
          New message
        </Button>
      </header>

      {composerOpen && (
        <div className="mb-5 rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 p-4 space-y-3">
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setSearchTerm(search.trim());
            }}
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a classmate or teacher by name"
              className="flex-1 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink"
            />
            <Button type="submit" size="sm" variant="outline" aria-label="Search people">
              <Search className="h-4 w-4" />
            </Button>
          </form>
          <div className="max-h-56 overflow-y-auto divide-y divide-border dark:divide-white/10">
            {(people.data?.items ?? []).map((person) => (
              <button
                key={person.id}
                onClick={() => createThread.mutate(person.id)}
                disabled={createThread.isPending}
                className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-surface-secondary dark:hover:bg-white/5 rounded-lg px-2 disabled:opacity-50"
              >
                <span className="h-8 w-8 rounded-full bg-coral-500/10 border border-coral-500/30 text-coral-500 flex items-center justify-center text-xs font-semibold">
                  {person.display_name?.[0]?.toUpperCase() || "U"}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm text-ink truncate">{person.display_name}</span>
                  <span className="block font-mono text-[10px] uppercase tracking-wide text-ink-tertiary">@{person.username} · {person.role}</span>
                </span>
              </button>
            ))}
            {people.isLoading && <p className="py-3 text-xs text-ink-tertiary">Searching…</p>}
            {people.data && people.data.items.length === 0 && (
              <p className="py-3 text-xs text-ink-tertiary">No one found. Try a different name.</p>
            )}
            {!people.data && !people.isLoading && (
              <p className="py-3 text-xs text-ink-tertiary">Search for someone to start a conversation.</p>
            )}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-[300px_1fr] rounded-xl border border-border dark:border-white/10 bg-surface dark:bg-night-500 overflow-hidden min-h-[560px]">
        <aside className={`border-r border-border dark:border-white/10 ${active ? "hidden md:block" : "block"}`}>
          {list.length === 0 ? (
            <div className="p-6 text-center">
              <MessageSquare className="h-8 w-8 mx-auto text-ink-tertiary mb-2" />
              <p className="text-sm text-ink">No conversations yet.</p>
              <p className="text-xs text-ink-tertiary mt-1">Start one with your teacher or a classmate.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border dark:divide-white/10">
              {list.map((thread) => (
                <li key={thread.id}>
                  <button
                    onClick={() => setActiveId(thread.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      activeId === thread.id
                        ? "bg-surface-secondary dark:bg-white/[0.04]"
                        : "hover:bg-surface-secondary dark:hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-ink truncate">
                        {thread.is_group && <Users className="h-3.5 w-3.5 text-ink-tertiary" />}
                        {thread.title || "Conversation"}
                      </span>
                      {thread.unread_count > 0 && <Badge size="sm" variant="coral">{thread.unread_count}</Badge>}
                    </div>
                    <p className="text-xs text-ink-tertiary mt-1 line-clamp-1">
                      {thread.last_message || "No messages yet"}
                    </p>
                    {thread.last_message_at && (
                      <p className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary mt-1">
                        {new Date(thread.last_message_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                      </p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className={`flex flex-col ${active ? "flex" : "hidden md:flex"}`}>
          {!active ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div>
                <MessageSquare className="h-10 w-10 mx-auto text-ink-tertiary mb-3" />
                <p className="text-ink font-medium">Pick a conversation</p>
                <p className="text-sm text-ink-secondary mt-1">Messages are synced with the desktop and mobile apps.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border dark:border-white/10 px-4 py-3">
                <button className="md:hidden p-1.5 -ml-1 text-ink-tertiary" onClick={() => setActiveId(null)} aria-label="Back to conversations">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{active.title || "Conversation"}</p>
                  <p className="font-mono text-[10px] uppercase tracking-wide text-ink-tertiary truncate">
                    {active.participant_names.filter(Boolean).join(", ") || "Class conversation"}
                  </p>
                </div>
              </div>

              <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.isLoading && <p className="text-xs text-ink-tertiary">Loading messages…</p>}
                {(messages.data ?? []).map((message) => {
                  const mine = message.sender_id === user?.id;
                  return (
                    <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 ${
                        mine
                          ? "bg-coral-500 text-white rounded-br-sm"
                          : "bg-surface-secondary dark:bg-white/[0.06] text-ink rounded-bl-sm"
                      }`}>
                        {!mine && <p className="text-[11px] font-medium opacity-80 mb-0.5">{message.sender_name}</p>}
                        <p className="text-sm whitespace-pre-line break-words">{message.body}</p>
                        <p className={`font-mono text-[9px] uppercase tracking-wide mt-1 ${mine ? "text-white/70" : "text-ink-tertiary"}`}>
                          {new Date(message.created_at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                className="border-t border-border dark:border-white/10 p-3 flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (draft.trim()) send.mutate(draft.trim());
                }}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message…"
                  className="flex-1 rounded-lg border border-border dark:border-white/10 bg-surface-secondary dark:bg-night-600 px-3 py-2 text-sm text-ink"
                />
                <Button type="submit" size="sm" loading={send.isPending} aria-label="Send message">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
              {send.isError && (
                <p role="alert" className="px-3 pb-2 text-xs text-red-600">
                  {(send.error as Error)?.message || "Message not sent."}
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
