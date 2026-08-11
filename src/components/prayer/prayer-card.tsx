"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  hasPrayed,
  markPrayed,
  subscribePrayed,
  unmarkPrayed,
} from "@/lib/browser-stores";
import { timeAgo } from "@/lib/utils";
import type { PrayerRequest } from "@/lib/types";

const CATEGORY_STYLE: Record<string, string> = {
  general: "bg-sunk text-muted",
  healing: "bg-leaf-wash text-leaf",
  family: "bg-gold-wash text-gold",
  studies: "bg-maroon-wash text-maroon",
  vocation: "bg-gold-wash text-gold",
  thanksgiving: "bg-leaf-wash text-leaf",
};

export function PrayerCard({ request }: { request: PrayerRequest }) {
  const [count, setCount] = useState(request.pray_count);
  const [busy, setBusy] = useState(false);

  const prayed = useSyncExternalStore(
    subscribePrayed,
    useCallback(() => hasPrayed(request.id), [request.id]),
    () => false,
  );

  async function pray() {
    if (prayed || busy) return;
    setBusy(true);

    // Optimistic — the gesture should feel immediate.
    markPrayed(request.id);
    setCount((c) => c + 1);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("pray_for", {
      request_id: request.id,
    });

    if (error) {
      unmarkPrayed(request.id);
      setCount((c) => Math.max(c - 1, 0));
    } else if (typeof data === "number") {
      setCount(data);
    }
    setBusy(false);
  }

  const who = request.is_anonymous
    ? "Anonymous"
    : request.name?.trim() || "A friend";

  return (
    <article className="card flex h-full flex-col p-5">
      <div className="mb-3 flex items-center gap-2">
        <span
          className={`chip ${CATEGORY_STYLE[request.category] ?? CATEGORY_STYLE.general}`}
        >
          {request.category}
        </span>
        {request.status === "answered" && (
          <span className="chip bg-leaf-wash text-leaf">✓ Answered</span>
        )}
        <span className="ml-auto text-xs text-subtle">
          {timeAgo(request.created_at)}
        </span>
      </div>

      <p className="flex-1 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink">
        {request.intention}
      </p>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="text-xs text-subtle">— {who}</span>

        <button
          onClick={pray}
          disabled={prayed || busy}
          className={`chip transition-colors ${
            prayed
              ? "bg-maroon-wash text-maroon"
              : "bg-sunk text-muted hover:bg-maroon-wash hover:text-maroon"
          }`}
          aria-label="I prayed for this intention"
        >
          🕯 {prayed ? "Prayed" : "I prayed"}
          {count > 0 && <span className="tabular-nums">· {count}</span>}
        </button>
      </div>
    </article>
  );
}
