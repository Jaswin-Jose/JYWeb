"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUpload } from "@/components/media-upload";
import { Field } from "@/components/admin/reflection-editor";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import type { Notice } from "@/lib/types";

export function NoticeManager({
  notices,
  authorId,
}: {
  notices: Notice[];
  authorId: string;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(notices.length === 0);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function togglePin(notice: Notice) {
    setBusyId(notice.id);
    const supabase = createClient();
    await supabase
      .from("notices")
      .update({ is_pinned: !notice.is_pinned })
      .eq("id", notice.id);
    setBusyId(null);
    router.refresh();
  }

  async function remove(notice: Notice) {
    if (!confirm(`Delete "${notice.title}"?`)) return;
    setBusyId(notice.id);
    const supabase = createClient();
    await supabase.from("notices").delete().eq("id", notice.id);
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Notice board</h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className={showForm ? "btn btn-ghost" : "btn btn-primary"}
        >
          {showForm ? "Close" : "＋ New notice"}
        </button>
      </div>

      {showForm && (
        <NoticeForm
          authorId={authorId}
          onDone={() => {
            setShowForm(false);
            router.refresh();
          }}
        />
      )}

      {notices.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          Nothing on the board yet.
        </p>
      ) : (
        <ul className="grid gap-3">
          {notices.map((n) => (
            <li
              key={n.id}
              className={`card flex items-center gap-4 p-4 ${busyId === n.id ? "opacity-50" : ""}`}
            >
              {n.poster_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={n.poster_url}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-lg bg-sunk object-contain"
                />
              ) : (
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-maroon-wash text-xl">
                  📣
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{n.title}</p>
                <p className="text-xs text-subtle">
                  {formatDate(n.published_at)}
                  {n.expires_at && ` · expires ${formatDate(n.expires_at)}`}
                </p>
              </div>

              <button
                onClick={() => togglePin(n)}
                disabled={busyId === n.id}
                className={`chip ${n.is_pinned ? "bg-gold text-[#23180f]" : "bg-sunk text-muted"}`}
              >
                📌 {n.is_pinned ? "Pinned" : "Pin"}
              </button>

              <button
                onClick={() => remove(n)}
                disabled={busyId === n.id}
                className="shrink-0 text-sm font-semibold text-maroon hover:underline"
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

function NoticeForm({
  authorId,
  onDone,
}: {
  authorId: string;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [poster, setPoster] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [pinned, setPinned] = useState(false);
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.from("notices").insert({
      title: title.trim(),
      description: description.trim() || null,
      poster_url: poster,
      link_url: link.trim() || null,
      is_pinned: pinned,
      expires_at: expires ? new Date(expires).toISOString() : null,
      author_id: authorId,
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
      <MediaUpload
        folder="notices"
        kind="image"
        value={poster}
        onChange={setPoster}
        label="Poster"
        hint="The whole poster is shown, uncropped"
      />

      <Field label="Title" required>
        <input
          className="field"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Campus retreat — 12 & 13 September"
        />
      </Field>

      <Field label="Description">
        <textarea
          className="field min-h-24 resize-y"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Registration closes on the 8th. Bring a Bible and a notebook."
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Link">
          <input
            className="field"
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://forms.gle/…"
          />
        </Field>

        <Field label="Take it down on">
          <input
            className="field"
            type="date"
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
          />
        </Field>
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted">
        <input
          type="checkbox"
          checked={pinned}
          onChange={(e) => setPinned(e.target.checked)}
          className="h-4 w-4 accent-[var(--maroon)]"
        />
        Pin to the top of the board
      </label>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex gap-3">
        <button className="btn btn-primary" disabled={busy || !title.trim()}>
          {busy ? "Posting…" : "Post notice"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}
