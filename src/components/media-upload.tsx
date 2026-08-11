"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "jy-media";

export const ACCEPT: Record<string, string> = {
  image: "image/png,image/jpeg,image/webp,image/gif,image/avif",
  video: "video/mp4,video/webm,video/quicktime",
  audio: "audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/webm",
};

/** Must stay at or under the bucket's file_size_limit in schema.sql. */
export const MAX_BYTES = 50 * 1024 * 1024;

export async function uploadToBucket(file: File, folder: string) {
  const supabase = createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "31536000", upsert: false });

  if (error) throw error;

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return publicUrl;
}

export function MediaUpload({
  folder,
  kind = "image",
  value,
  onChange,
  label,
  hint,
}: {
  folder: string;
  kind?: "image" | "video" | "audio";
  value: string | null;
  onChange: (url: string | null) => void;
  label: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(file: File | undefined) {
    if (!file) return;
    setError(null);

    if (file.size > MAX_BYTES) {
      setError(
        `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 50 MB.`,
      );
      return;
    }

    setBusy(true);
    try {
      onChange(await uploadToBucket(file, folder));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-2">
      <span className="text-xs font-semibold text-muted">{label}</span>

      {value ? (
        <div className="card overflow-hidden">
          <MediaPreview url={value} kind={kind} />
          <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2">
            <span className="truncate text-xs text-subtle">{value.split("/").pop()}</span>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="shrink-0 text-xs font-semibold text-maroon hover:underline"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="grid place-items-center rounded-xl border-2 border-dashed border-line-strong bg-sunk px-4 py-8 text-sm text-muted transition-colors hover:border-gold hover:text-ink disabled:opacity-60"
        >
          {busy ? (
            "Uploading…"
          ) : (
            <>
              <span className="text-xl">＋</span>
              <span className="mt-1 font-medium">Choose a {kind}</span>
              {hint && <span className="mt-0.5 text-xs text-subtle">{hint}</span>}
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT[kind]}
        className="hidden"
        onChange={(e) => handle(e.target.files?.[0])}
      />

      {error && <p className="text-xs text-maroon">{error}</p>}
    </div>
  );
}

export function MediaPreview({
  url,
  kind,
  className = "",
}: {
  url: string;
  kind: "image" | "video" | "audio";
  className?: string;
}) {
  if (kind === "video") {
    return (
      <video
        src={url}
        controls
        preload="metadata"
        className={`w-full bg-black ${className}`}
      />
    );
  }
  if (kind === "audio") {
    return (
      <div className={`bg-gold-wash p-4 ${className}`}>
        <audio src={url} controls preload="metadata" className="w-full" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className={`w-full object-cover ${className}`}
      loading="lazy"
    />
  );
}

/** Multi-file variant, used for gathering photo sets. */
export function MultiImageUpload({
  folder,
  values,
  onChange,
}: {
  folder: string;
  values: string[];
  onChange: (urls: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setBusy(true);
    try {
      const uploaded = await Promise.all(
        Array.from(files)
          .filter((f) => f.size <= MAX_BYTES)
          .map((f) => uploadToBucket(f, folder)),
      );
      onChange([...values, ...uploaded]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-2">
      <span className="text-xs font-semibold text-muted">
        Gathering photos <span className="font-normal text-subtle">(optional)</span>
      </span>

      {values.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {values.map((url) => (
            <div key={url} className="group relative overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="aspect-square w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange(values.filter((u) => u !== url))}
                className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                aria-label="Remove photo"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="rounded-xl border-2 border-dashed border-line-strong bg-sunk px-4 py-5 text-sm text-muted transition-colors hover:border-gold hover:text-ink disabled:opacity-60"
      >
        {busy ? "Uploading…" : values.length ? "Add more photos" : "＋ Add photos"}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.image}
        multiple
        className="hidden"
        onChange={(e) => handle(e.target.files)}
      />

      {error && <p className="text-xs text-maroon">{error}</p>}
    </div>
  );
}
