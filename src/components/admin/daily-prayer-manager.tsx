"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field } from "@/components/admin/reflection-editor";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/utils";
import type { DailyPrayer, PrayerKind } from "@/lib/types";

const KINDS: PrayerKind[] = [
  "daily",
  "morning",
  "night",
  "marian",
  "eucharistic",
  "seasonal",
];

export function DailyPrayerManager({ prayers }: { prayers: DailyPrayer[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<DailyPrayer | "new" | null>(
    prayers.length === 0 ? "new" : null,
  );

  async function remove(prayer: DailyPrayer) {
    if (!confirm(`Delete "${prayer.title_en ?? prayer.title_ml}"?`)) return;
    const supabase = createClient();
    await supabase.from("daily_prayers").delete().eq("id", prayer.id);
    router.refresh();
  }

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Daily prayers</h2>
        <button
          onClick={() => setEditing(editing === "new" ? null : "new")}
          className={editing === "new" ? "btn btn-ghost" : "btn btn-primary"}
        >
          {editing === "new" ? "Close" : "＋ New prayer"}
        </button>
      </div>

      {editing && (
        <PrayerForm
          key={editing === "new" ? "new" : editing.id}
          existing={editing === "new" ? undefined : editing}
          onDone={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {prayers.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No prayers yet.</p>
      ) : (
        <ul className="grid gap-3">
          {prayers.map((p) => (
            <li key={p.id} className="card flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {p.title_en ?? p.title_ml}
                  {p.title_ml && p.title_en && (
                    <span className="malayalam ml-2 text-sm font-normal text-muted">
                      {p.title_ml}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 flex gap-2 text-xs text-subtle">
                  <span className="chip bg-sunk">{p.category}</span>
                  <span className={p.body_ml ? "text-leaf" : "text-subtle"}>
                    {p.body_ml ? "✓ Malayalam" : "— Malayalam"}
                  </span>
                  <span className={p.body_en ? "text-leaf" : "text-subtle"}>
                    {p.body_en ? "✓ English" : "— English"}
                  </span>
                </p>
              </div>

              <button
                onClick={() => setEditing(p)}
                className="text-sm font-semibold text-muted hover:text-maroon"
              >
                Edit
              </button>
              <button
                onClick={() => remove(p)}
                className="text-sm font-semibold text-maroon hover:underline"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PrayerForm({
  existing,
  onDone,
}: {
  existing?: DailyPrayer;
  onDone: () => void;
}) {
  const [titleEn, setTitleEn] = useState(existing?.title_en ?? "");
  const [titleMl, setTitleMl] = useState(existing?.title_ml ?? "");
  const [bodyEn, setBodyEn] = useState(existing?.body_en ?? "");
  const [bodyMl, setBodyMl] = useState(existing?.body_ml ?? "");
  const [category, setCategory] = useState<PrayerKind>(
    existing?.category ?? "daily",
  );
  const [order, setOrder] = useState(String(existing?.sort_order ?? 100));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The table's CHECK constraints demand at least one title and one body.
  const ready =
    (titleEn.trim() || titleMl.trim()) && (bodyEn.trim() || bodyMl.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;

    setBusy(true);
    setError(null);

    const supabase = createClient();
    const payload = {
      title_en: titleEn.trim() || null,
      title_ml: titleMl.trim() || null,
      body_en: bodyEn.trim() || null,
      body_ml: bodyMl.trim() || null,
      category,
      sort_order: Number(order) || 100,
    };

    const { error } = existing
      ? await supabase
          .from("daily_prayers")
          .update(payload)
          .eq("id", existing.id)
      : await supabase.from("daily_prayers").insert({
          ...payload,
          slug: slugify(titleEn || titleMl || "prayer"),
        });

    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={submit} className="card grid gap-5 p-6">
      <p className="text-sm text-muted">
        Fill in whichever languages you have. A prayer with only Malayalam, or
        only English, displays fine on its own.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Title (English)">
          <input
            className="field"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="Our Father"
          />
        </Field>

        <Field label="Title (Malayalam)">
          <input
            className="field malayalam"
            value={titleMl}
            onChange={(e) => setTitleMl(e.target.value)}
            placeholder="സ്വർഗ്ഗസ്ഥനായ ഞങ്ങളുടെ പിതാവേ"
          />
        </Field>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Field label="Prayer (English)">
          <textarea
            className="field min-h-48 resize-y leading-relaxed"
            value={bodyEn}
            onChange={(e) => setBodyEn(e.target.value)}
            placeholder="Our Father, who art in heaven…"
          />
        </Field>

        <Field label="Prayer (Malayalam)">
          <textarea
            className="field malayalam min-h-48 resize-y"
            value={bodyMl}
            onChange={(e) => setBodyMl(e.target.value)}
            placeholder="സ്വർഗ്ഗസ്ഥനായ ഞങ്ങളുടെ പിതാവേ…"
          />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category" required>
          <select
            className="field capitalize"
            value={category}
            onChange={(e) => setCategory(e.target.value as PrayerKind)}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Sort order">
          <input
            className="field"
            type="number"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          />
          <span className="text-xs text-subtle">Lower numbers come first.</span>
        </Field>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex gap-3">
        <button className="btn btn-primary" disabled={busy || !ready}>
          {busy ? "Saving…" : existing ? "Save changes" : "Add prayer"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-ghost">
          Cancel
        </button>
      </div>

      {!ready && (
        <p className="text-xs text-subtle">
          Add at least one title and the prayer text in at least one language.
        </p>
      )}
    </form>
  );
}
