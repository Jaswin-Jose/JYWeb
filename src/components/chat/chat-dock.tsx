"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChatRoom } from "@/components/chat/chat-room";
import type { Profile } from "@/lib/types";

/** Floating chat launcher, present on every page for signed-in members. */
export function ChatDock({
  profile,
}: {
  profile: (Profile & { email: string | null }) | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // The dedicated /chat page already is the chat; a floating copy of it there
  // would just fight for the same scroll.
  if (!profile || pathname.startsWith("/chat")) return null;

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-5 z-40 flex h-[min(30rem,70vh)] w-[min(23rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-elevated shadow-float">
          <header className="flex items-center gap-2 border-b border-line bg-sunk px-4 py-3">
            <span className="h-2 w-2 rounded-full bg-leaf" />
            <h2 className="font-serif text-sm font-semibold">Community chat</h2>
            <a
              href="/chat"
              className="ml-auto text-xs text-subtle hover:text-maroon"
            >
              Open full ↗
            </a>
            <button
              onClick={() => setOpen(false)}
              className="text-subtle hover:text-maroon"
              aria-label="Close chat"
            >
              ✕
            </button>
          </header>

          <ChatRoom profile={profile} className="flex-1" />
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-maroon text-white shadow-float transition-transform hover:scale-105"
        aria-label={open ? "Close chat" : "Open community chat"}
        aria-expanded={open}
      >
        {open ? (
          <span className="text-xl">✕</span>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.4 1.2 4.6 3.1 6.1-.1 1.2-.6 2.6-1.6 3.7 1.9-.2 3.6-1 4.8-1.9 1.1.3 2.4.5 3.7.5 5.5 0 10-3.8 10-8.4S17.5 3 12 3z" />
          </svg>
        )}
      </button>
    </>
  );
}
