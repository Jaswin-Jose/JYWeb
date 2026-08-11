"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUpload } from "@/components/media-upload";
import { ErrorNote, SuccessNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

export function AccountForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [batch, setBatch] = useState(profile.batch ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatar, setAvatar] = useState<string | null>(profile.avatar_url);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || "Friend",
        batch: batch.trim() || null,
        bio: bio.trim() || null,
        avatar_url: avatar,
      })
      .eq("id", profile.id);

    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }

    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 4000);
  }

  return (
    <form onSubmit={save} className="card grid gap-5 p-6">
      <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
        <MediaUpload
          folder={`avatars/${profile.id}`}
          kind="image"
          value={avatar}
          onChange={setAvatar}
          label="Your photo"
        />

        <div className="grid content-start gap-5">
          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-muted">
              Display name
            </span>
            <input
              className="field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={60}
            />
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-semibold text-muted">
              Batch <span className="font-normal text-subtle">(optional)</span>
            </span>
            <input
              className="field"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              placeholder="2022–26"
            />
          </label>
        </div>
      </div>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">
          About you <span className="font-normal text-subtle">(optional)</span>
        </span>
        <textarea
          className="field min-h-24 resize-y"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={400}
        />
      </label>

      {error && <ErrorNote>{error}</ErrorNote>}
      {saved && <SuccessNote>Saved.</SuccessNote>}

      <button className="btn btn-primary justify-self-start" disabled={busy}>
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
