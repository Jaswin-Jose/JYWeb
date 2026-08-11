"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/site-header";
import { createClient } from "@/lib/supabase/client";
import { formatTime } from "@/lib/utils";
import type { ChatMessage, Profile } from "@/lib/types";

type Row = ChatMessage & {
  author: Pick<Profile, "id" | "full_name" | "avatar_url"> | null;
};

const PAGE = 60;

export function ChatRoom({
  profile,
  room = "general",
  className = "",
}: {
  profile: Profile;
  room?: string;
  className?: string;
}) {
  const [messages, setMessages] = useState<Row[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Cache of profiles, so a realtime row (which arrives without its join)
  // can be given an author without a round trip per message.
  const authorCache = useRef(new Map<string, Row["author"]>());

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
      block: "end",
    });
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function load() {
      const { data } = await supabase
        .from("chat_messages")
        .select("*, author:profiles(id, full_name, avatar_url)")
        .eq("room", room)
        .order("created_at", { ascending: false })
        .limit(PAGE);

      if (!active) return;

      const rows = ((data ?? []) as unknown as Row[]).reverse();
      rows.forEach((r) => {
        if (r.author) authorCache.current.set(r.user_id, r.author);
      });

      setMessages(rows);
      setLoading(false);
      requestAnimationFrame(() => scrollToBottom(false));
    }

    load();

    const channel = supabase
      .channel(`chat:${room}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room=eq.${room}`,
        },
        async (payload) => {
          const row = payload.new as ChatMessage;

          let author = authorCache.current.get(row.user_id) ?? null;
          if (!author) {
            const { data } = await supabase
              .from("profiles")
              .select("id, full_name, avatar_url")
              .eq("id", row.user_id)
              .single();
            author = data ?? null;
            if (author) authorCache.current.set(row.user_id, author);
          }

          if (!active) return;
          setMessages((prev) =>
            // The sender already inserted this optimistically.
            prev.some((m) => m.id === row.id) ? prev : [...prev, { ...row, author }],
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "chat_messages" },
        (payload) => {
          const gone = payload.old as { id: string };
          setMessages((prev) => prev.filter((m) => m.id !== gone.id));
        },
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [room, scrollToBottom]);

  // Follow new messages only when the reader is already near the bottom —
  // yanking them down mid-scroll would be rude.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const nearBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) scrollToBottom();
  }, [messages, scrollToBottom]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setError(null);
    setDraft("");

    const supabase = createClient();
    const { data, error } = await supabase
      .from("chat_messages")
      .insert({ room, user_id: profile.id, body })
      .select("*, author:profiles(id, full_name, avatar_url)")
      .single();

    if (error) {
      setError(error.message);
      setDraft(body);
    } else if (data) {
      const row = data as unknown as Row;
      setMessages((prev) =>
        prev.some((m) => m.id === row.id) ? prev : [...prev, row],
      );
      scrollToBottom();
    }

    setSending(false);
  }

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div
        ref={scrollerRef}
        className="flex-1 space-y-1 overflow-y-auto px-4 py-4"
      >
        {loading ? (
          <p className="py-8 text-center text-sm text-subtle">Loading…</p>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-subtle">
            Nothing here yet. Say hello 👋
          </p>
        ) : (
          messages.map((m, i) => (
            <Bubble
              key={m.id}
              message={m}
              mine={m.user_id === profile.id}
              // Collapse the avatar/name when the same person speaks twice.
              grouped={
                i > 0 &&
                messages[i - 1].user_id === m.user_id &&
                new Date(m.created_at).getTime() -
                  new Date(messages[i - 1].created_at).getTime() <
                  5 * 60 * 1000
              }
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="border-t border-line px-4 py-2 text-xs text-maroon">
          {error}
        </p>
      )}

      <form
        onSubmit={send}
        className="flex items-end gap-2 border-t border-line bg-elevated p-3"
      >
        <textarea
          className="field max-h-28 min-h-10 flex-1 resize-none py-2"
          rows={1}
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(e);
            }
          }}
          placeholder="Message the community…"
        />
        <button
          className="btn btn-primary !px-4 !py-2"
          disabled={sending || !draft.trim()}
          aria-label="Send message"
        >
          ➤
        </button>
      </form>
    </div>
  );
}

function Bubble({
  message,
  mine,
  grouped,
}: {
  message: Row;
  mine: boolean;
  grouped: boolean;
}) {
  return (
    <div className={`flex gap-2 ${mine ? "flex-row-reverse" : ""} ${grouped ? "mt-0.5" : "mt-3"}`}>
      <div className="w-7 shrink-0">
        {!grouped && message.author && (
          <Avatar profile={message.author} size={28} />
        )}
      </div>

      <div className={`min-w-0 max-w-[78%] ${mine ? "items-end text-right" : ""}`}>
        {!grouped && (
          <p className="mb-0.5 px-1 text-[0.7rem] text-subtle">
            {mine ? "You" : (message.author?.full_name ?? "Someone")} ·{" "}
            {formatTime(message.created_at)}
          </p>
        )}
        <div
          className={`inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
            mine
              ? "rounded-br-sm bg-maroon text-white"
              : "rounded-bl-sm bg-sunk text-ink"
          }`}
        >
          {message.body}
        </div>
      </div>
    </div>
  );
}
