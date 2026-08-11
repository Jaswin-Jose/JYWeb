"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MultiImageUpload } from "@/components/media-upload";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { toPlainText } from "@/lib/sanitize";
import type { Reflection } from "@/lib/types";

export function ReflectionEditor({
  existing,
  authorId,
}: {
  existing?: Reflection;
  authorId: string;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(existing?.title ?? "");
  const [date, setDate] = useState(
    existing?.gathering_date ?? new Date().toISOString().slice(0, 10),
  );
  const [ref, setRef] = useState(existing?.scripture_ref ?? "");
  const [verse, setVerse] = useState(existing?.scripture_text ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [ledBy, setLedBy] = useState(existing?.led_by ?? "");
  const [photos, setPhotos] = useState<string[]>(existing?.photo_urls ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plain = toPlainText(body);
  const wordCount = plain ? plain.split(/\s+/).length : 0;

  async function save(e: React.FormEvent) {
    e.preventDefault();

    // The editor emits "<p></p>" for an empty document, which would satisfy a
    // required textarea but store nothing readable.
    if (!plain) {
      setError("The reflection body can't be empty.");
      return;
    }

    setBusy(true);
    setError(null);

    const supabase = createClient();
    const payload = {
      title: title.trim(),
      gathering_date: date,
      scripture_ref: ref.trim() || null,
      scripture_text: verse.trim() || null,
      body: body.trim(),
      led_by: ledBy.trim() || null,
      photo_urls: photos,
      author_id: authorId,
    };

    const { error } = existing
      ? await supabase.from("reflections").update(payload).eq("id", existing.id)
      : await supabase.from("reflections").insert(payload);

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    router.push("/admin/reflections");
    router.refresh();
  }

  async function remove() {
    if (!existing) return;
    if (!confirm("Delete this reflection? This cannot be undone.")) return;

    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("reflections")
      .delete()
      .eq("id", existing.id);

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    router.push("/admin/reflections");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Title" required>
          <input
            className="field"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Abide in the vine"
          />
        </Field>

        <Field label="Gathering date" required>
          <input
            className="field"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>

        <Field label="Scripture reference">
          <input
            className="field"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="John 15:1–8"
          />
        </Field>

        <Field label="Led by">
          <input
            className="field"
            value={ledBy}
            onChange={(e) => setLedBy(e.target.value)}
            placeholder="Fr. Joseph / the animators"
          />
        </Field>
      </div>

      <Field label="The scripture text">
        <textarea
          className="field min-h-24 resize-y"
          value={verse}
          onChange={(e) => setVerse(e.target.value)}
          placeholder="I am the true vine, and my Father is the gardener…"
        />
      </Field>

      <Field label="The reflection" required>
        <RichTextEditor
          value={body}
          onChange={setBody}
          minHeight="24rem"
          placeholder="Write it up in full — what was shared, the points that landed, what we were sent out with. Select any text to format it."
        />
        <span className="text-xs text-subtle">
          {wordCount} words · select text to bold, italicise or add a heading
        </span>
      </Field>

      <MultiImageUpload folder="reflections" values={photos} onChange={setPhotos} />

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : existing ? "Save changes" : "Publish reflection"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="btn btn-ghost"
        >
          Cancel
        </button>
        {existing && (
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="ml-auto text-sm font-semibold text-maroon hover:underline"
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

export function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs font-semibold text-muted">
        {label}
        {!required && <span className="font-normal text-subtle"> (optional)</span>}
      </span>
      {children}
    </label>
  );
}
