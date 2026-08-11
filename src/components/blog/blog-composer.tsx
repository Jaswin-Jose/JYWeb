"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUpload } from "@/components/media-upload";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { YouTubeEmbed } from "@/components/blog/youtube-embed";
import { parseYouTubeId, youTubeWatchUrl } from "@/lib/youtube";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { toPlainText } from "@/lib/sanitize";
import { excerptFrom, slugify } from "@/lib/utils";
import type { MediaType, Profile } from "@/lib/types";

const KINDS: { value: MediaType; label: string; icon: string; hint: string }[] = [
  { value: "text", label: "Writing", icon: "✍️", hint: "A testimony, reflection or poem" },
  { value: "image", label: "Image", icon: "🖼", hint: "A photo, artwork or poster" },
  { value: "video", label: "Video", icon: "▶", hint: "A YouTube link" },
  { value: "audio", label: "Audio", icon: "♫", hint: "A song or a spoken word" },
];

export function BlogComposer({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [kind, setKind] = useState<MediaType>("text");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Video posts store the canonical watch URL rather than an uploaded file.
  const videoId = parseYouTubeId(videoUrl);
  const badVideoUrl = videoUrl.trim().length > 0 && !videoId;

  // Mirrors the CHECK constraints in schema.sql, so the user hears about a
  // problem here rather than as a Postgres error. Checked against the plain
  // text because an "empty" rich editor still emits "<p></p>".
  const plain = toPlainText(body);
  const resolvedMedia = kind === "video" ? (videoId ? youTubeWatchUrl(videoId) : null) : mediaUrl;
  const needsMedia = kind !== "text" && !resolvedMedia;
  const needsBody = kind === "text" && !plain;
  const ready = title.trim().length >= 3 && !needsMedia && !needsBody;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;

    setBusy(true);
    setError(null);

    const slug = slugify(title);
    const supabase = createClient();

    const { error } = await supabase.from("blogs").insert({
      author_id: profile.id,
      title: title.trim(),
      slug,
      body: plain ? body.trim() : null,
      // Excerpts appear in cards and meta tags, so they must be tag-free.
      excerpt: excerptFrom(plain, 180) || null,
      media_type: kind,
      media_url: resolvedMedia,
      cover_url: coverUrl,
      tags: tags
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean)
        .slice(0, 6),
      status: "published",
    });

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    router.push(`/blogs/${slug}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-xs font-semibold text-muted">
          What kind of post?
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              onClick={() => {
                setKind(k.value);
                setMediaUrl(null);
              }}
              className={`rounded-xl border p-3 text-left transition-colors ${
                kind === k.value
                  ? "border-maroon bg-maroon-wash"
                  : "border-line hover:border-line-strong"
              }`}
            >
              <span className="text-lg">{k.icon}</span>
              <span className="mt-1 block text-sm font-semibold">{k.label}</span>
              <span className="mt-0.5 block text-[0.7rem] leading-snug text-subtle">
                {k.hint}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">Title</span>
        <input
          className="field"
          required
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What God did on a Tuesday afternoon"
        />
      </label>

      {kind === "video" ? (
        <div className="grid gap-1.5">
          <span className="text-xs font-semibold text-muted">YouTube link</span>
          <input
            className="field"
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
          />
          {badVideoUrl && (
            <span className="text-xs text-maroon">
              That doesn&apos;t look like a YouTube link. Paste the full URL
              from the address bar or the Share button.
            </span>
          )}
          {videoId && (
            <div className="card mt-1 overflow-hidden">
              <YouTubeEmbed videoId={videoId} title={title} />
            </div>
          )}
          <span className="text-xs text-subtle">
            Upload to YouTube as <strong>Unlisted</strong> — it won&apos;t appear
            in search or on the channel, but anyone with this page can watch it.
            Shorts and youtu.be links work too.
          </span>
        </div>
      ) : (
        kind !== "text" && (
          <MediaUpload
            folder={`blogs/${kind}`}
            kind={kind as "image" | "audio"}
            value={mediaUrl}
            onChange={setMediaUrl}
            label={`Your ${kind}`}
            hint="Up to 50 MB"
          />
        )
      )}

      {kind === "audio" && (
        <MediaUpload
          folder="blogs/covers"
          kind="image"
          value={coverUrl}
          onChange={setCoverUrl}
          label="Cover image (optional)"
          hint="Shown on the blog list"
        />
      )}

      <div className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">
          {kind === "text" ? "Your post" : "Say something about it (optional)"}
        </span>
        <RichTextEditor
          value={body}
          onChange={setBody}
          minHeight={kind === "text" ? "18rem" : "9rem"}
          placeholder={
            kind === "text"
              ? "Write freely. Select any text to bold or italicise it."
              : "A line or two of context…"
          }
        />
      </div>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">
          Tags <span className="font-normal text-subtle">(comma separated, up to 6)</span>
        </span>
        <input
          className="field"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="testimony, retreat, worship"
        />
      </label>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={busy || !ready}>
          {busy ? "Publishing…" : "Publish post"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="btn btn-ghost"
        >
          Cancel
        </button>
      </div>

      {!ready && title.trim().length >= 3 && (
        <p className="text-xs text-subtle">
          {needsMedia
            ? `Add the ${kind} file to publish.`
            : needsBody
              ? "Write something in the body to publish."
              : null}
        </p>
      )}
    </form>
  );
}
