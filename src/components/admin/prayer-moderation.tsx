"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/utils";
import type { PrayerRequest, PrayerStatus } from "@/lib/types";

const FILTERS: { value: PrayerStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "approved", label: "On the wall" },
  { value: "answered", label: "Answered" },
  { value: "hidden", label: "Hidden" },
];

export function PrayerModeration({ requests }: { requests: PrayerRequest[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<PrayerStatus | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const shown =
    filter === "all" ? requests : requests.filter((r) => r.status === filter);

  async function setStatus(request: PrayerRequest, status: PrayerStatus) {
    setBusyId(request.id);
    const supabase = createClient();
    await supabase
      .from("prayer_requests")
      .update({ status })
      .eq("id", request.id);
    setBusyId(null);
    router.refresh();
  }

  async function remove(request: PrayerRequest) {
    if (!confirm("Delete this intention permanently?")) return;
    setBusyId(request.id);
    const supabase = createClient();
    await supabase.from("prayer_requests").delete().eq("id", request.id);
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Prayer wall</h2>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`chip transition-colors ${
                filter === f.value
                  ? "bg-maroon text-white"
                  : "bg-sunk text-muted hover:text-maroon"
              }`}
            >
              {f.label} (
              {f.value === "all"
                ? requests.length
                : requests.filter((r) => r.status === f.value).length}
              )
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted">
        Anyone can post here without an account. Hide anything that shouldn&apos;t
        be public; mark an intention answered when the person tells you it is.
      </p>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Nothing here.</p>
      ) : (
        <ul className="grid gap-3">
          {shown.map((r) => (
            <li
              key={r.id}
              className={`card p-4 ${busyId === r.id ? "opacity-50" : ""} ${
                r.status === "hidden" ? "opacity-60" : ""
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="chip bg-sunk text-muted">{r.category}</span>
                {r.status !== "approved" && (
                  <span
                    className={`chip ${r.status === "answered" ? "bg-leaf-wash text-leaf" : "bg-maroon-wash text-maroon"}`}
                  >
                    {r.status}
                  </span>
                )}
                <span className="text-subtle">
                  {r.is_anonymous ? "Anonymous" : (r.name ?? "A friend")} ·{" "}
                  {timeAgo(r.created_at)} · 🕯 {r.pray_count}
                </span>
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed">
                {r.intention}
              </p>

              <div className="mt-3 flex flex-wrap gap-3 border-t border-line pt-3 text-sm font-semibold">
                {r.status !== "approved" && (
                  <button
                    onClick={() => setStatus(r, "approved")}
                    className="text-muted hover:text-leaf"
                  >
                    Show on wall
                  </button>
                )}
                {r.status !== "answered" && (
                  <button
                    onClick={() => setStatus(r, "answered")}
                    className="text-muted hover:text-leaf"
                  >
                    Mark answered
                  </button>
                )}
                {r.status !== "hidden" && (
                  <button
                    onClick={() => setStatus(r, "hidden")}
                    className="text-muted hover:text-maroon"
                  >
                    Hide
                  </button>
                )}
                <button
                  onClick={() => remove(r)}
                  className="ml-auto text-maroon hover:underline"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
