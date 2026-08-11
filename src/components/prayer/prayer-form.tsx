"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ErrorNote, SuccessNote } from "@/components/ui";
import type { PrayerCategory } from "@/lib/types";

const CATEGORIES: { value: PrayerCategory; label: string }[] = [
  { value: "general", label: "General" },
  { value: "healing", label: "Healing" },
  { value: "family", label: "Family" },
  { value: "studies", label: "Studies & exams" },
  { value: "vocation", label: "Vocation" },
  { value: "thanksgiving", label: "Thanksgiving" },
];

export function PrayerForm() {
  const router = useRouter();
  const [intention, setIntention] = useState("");
  const [name, setName] = useState("");
  const [anon, setAnon] = useState(false);
  const [category, setCategory] = useState<PrayerCategory>("general");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (intention.trim().length < 3) return;

    setBusy(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("prayer_requests").insert({
      intention: intention.trim(),
      name: anon ? null : name.trim() || null,
      is_anonymous: anon,
      category,
      author_id: anon ? null : (user?.id ?? null),
    });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    setIntention("");
    setName("");
    setDone(true);
    router.refresh();
    setTimeout(() => setDone(false), 5000);
  }

  return (
    <form onSubmit={submit} className="card p-5">
      <h2 className="font-serif text-xl font-semibold">Share an intention</h2>
      <p className="mt-1 text-sm text-muted">
        It appears on the wall straight away for everyone to pray over.
      </p>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-muted">
            What shall we pray for?
          </span>
          <textarea
            className="field min-h-32 resize-y"
            required
            maxLength={2000}
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            placeholder="Please pray for my grandmother's health, and for peace in our home…"
          />
          <span className="text-right text-[0.7rem] text-subtle">
            {intention.length}/2000
          </span>
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold text-muted">Category</span>
          <select
            className="field"
            value={category}
            onChange={(e) => setCategory(e.target.value as PrayerCategory)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        {!anon && (
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-muted">
              Your name <span className="font-normal text-subtle">(optional)</span>
            </span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ann Maria"
              maxLength={60}
            />
          </label>
        )}

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted">
          <input
            type="checkbox"
            checked={anon}
            onChange={(e) => setAnon(e.target.checked)}
            className="h-4 w-4 accent-[var(--maroon)]"
          />
          Post this anonymously
        </label>

        {error && <ErrorNote>{error}</ErrorNote>}
        {done && (
          <SuccessNote>
            Your intention is on the wall. We are praying with you. 🕯
          </SuccessNote>
        )}

        <button
          className="btn btn-primary w-full"
          disabled={busy || intention.trim().length < 3}
        >
          {busy ? "Sending…" : "Add to the wall"}
        </button>
      </div>
    </form>
  );
}
