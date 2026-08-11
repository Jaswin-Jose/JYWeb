"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/components/admin/reflection-editor";
import { ErrorNote, SuccessNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { pdfToPageImages, type ConvertProgress } from "@/lib/pdf-to-pages";
import { slugify } from "@/lib/utils";

type Phase =
  | { kind: "idle" }
  | { kind: "converting"; progress: ConvertProgress }
  | { kind: "uploading"; done: number; total: number }
  | { kind: "saving" };

export function BookUploader({
  adminId,
  nextOrder,
}: {
  adminId: string;
  nextOrder: number;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [author, setAuthor] = useState("");
  const [order, setOrder] = useState(String(nextOrder));

  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const busy = phase.kind !== "idle";

  function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    setDone(null);
    setFile(f);
    // Seed the title from the filename; the admin can fix it before saving.
    if (!title) {
      setTitle(
        f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim(),
      );
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title.trim()) return;

    setError(null);
    setDone(null);

    const supabase = createClient();
    const slug = slugify(title);

    try {
      // 1. Rasterise in this browser. No server, no timeout.
      const { pages, aspect } = await pdfToPageImages(file, (progress) =>
        setPhase({ kind: "converting", progress }),
      );

      if (pages.length === 0) throw new Error("That PDF produced no pages.");

      // 2. Upload the finished images.
      setPhase({ kind: "uploading", done: 0, total: pages.length });
      const urls: string[] = [];

      for (const page of pages) {
        const path = `books/${slug}/page-${String(page.index + 1).padStart(3, "0")}.webp`;

        const { error: uploadError } = await supabase.storage
          .from("jy-media")
          .upload(path, page.blob, {
            cacheControl: "31536000",
            contentType: "image/webp",
            upsert: true,
          });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("jy-media").getPublicUrl(path);

        urls.push(publicUrl);
        setPhase({
          kind: "uploading",
          done: urls.length,
          total: pages.length,
        });
      }

      // 3. Record it.
      setPhase({ kind: "saving" });
      const { error: insertError } = await supabase.from("books").insert({
        slug,
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        description: description.trim() || null,
        author: author.trim() || null,
        order_index: Number(order) || 100,
        pages: pages.length,
        aspect,
        page_urls: urls,
        uploaded_by: adminId,
      });

      if (insertError) throw insertError;

      setDone(`“${title.trim()}” is live — ${pages.length} pages.`);
      setFile(null);
      setTitle("");
      setSubtitle("");
      setDescription("");
      setAuthor("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPhase({ kind: "idle" });
    }
  }

  return (
    <form onSubmit={submit} className="card grid gap-5 p-6">
      <div>
        <h3 className="font-serif text-lg font-semibold">Upload a book</h3>
        <p className="mt-1 text-sm text-muted">
          Pick a PDF and it is converted to page images right here in your
          browser, then uploaded. Two-page spreads are split automatically, so
          it reads the same as the existing books. Nothing is sent anywhere
          until you press Publish.
        </p>
      </div>

      <div className="grid gap-2">
        <span className="text-xs font-semibold text-muted">PDF</span>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="rounded-xl border-2 border-dashed border-line-strong bg-sunk px-4 py-6 text-sm text-muted transition-colors hover:border-gold hover:text-ink disabled:opacity-60"
        >
          {file ? (
            <>
              <span className="block font-medium text-ink">{file.name}</span>
              <span className="mt-0.5 block text-xs text-subtle">
                {(file.size / 1024 / 1024).toFixed(1)} MB · click to change
              </span>
            </>
          ) : (
            <>
              <span className="text-xl">＋</span>
              <span className="mt-1 block font-medium">Choose a PDF</span>
              <span className="mt-0.5 block text-xs text-subtle">
                The PDF itself is never uploaded — only the page images
              </span>
            </>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Title" required>
          <input
            className="field"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="The Early World"
          />
        </Field>
        <Field label="Subtitle">
          <input
            className="field"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Genesis 1–11 · Book One"
          />
        </Field>
      </div>

      <Field label="Description">
        <textarea
          className="field min-h-24 resize-y"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this book about?"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Author or compiler">
          <input
            className="field"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </Field>
        <Field label="Reading order">
          <input
            className="field"
            type="number"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          />
          <span className="text-xs text-subtle">Lower numbers come first.</span>
        </Field>
      </div>

      {busy && <ProgressPanel phase={phase} />}
      {error && <ErrorNote>{error}</ErrorNote>}
      {done && <SuccessNote>{done}</SuccessNote>}

      <button
        className="btn btn-primary justify-self-start"
        disabled={busy || !file || !title.trim()}
      >
        {busy ? "Working…" : "Publish book"}
      </button>

      {busy && (
        <p className="text-xs text-subtle">
          Keep this tab open — the conversion is happening on this device.
        </p>
      )}
    </form>
  );
}

function ProgressPanel({ phase }: { phase: Phase }) {
  let label = "";
  let pct = 0;

  if (phase.kind === "converting") {
    const { stage, page, totalPdfPages, producedPages } = phase.progress;
    if (stage === "loading") {
      label = "Reading the PDF…";
    } else {
      label = `Rendering page ${page} of ${totalPdfPages} — ${producedPages} pages produced`;
      pct = totalPdfPages ? (page / totalPdfPages) * 50 : 0;
    }
  } else if (phase.kind === "uploading") {
    label = `Uploading page ${phase.done} of ${phase.total}`;
    pct = 50 + (phase.done / phase.total) * 45;
  } else if (phase.kind === "saving") {
    label = "Saving…";
    pct = 98;
  }

  return (
    <div className="grid gap-2">
      <div className="h-2 overflow-hidden rounded-full bg-sunk">
        <div
          className="h-full rounded-full bg-maroon transition-all duration-300"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
