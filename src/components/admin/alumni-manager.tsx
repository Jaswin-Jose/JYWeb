"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUpload } from "@/components/media-upload";
import { Field } from "@/components/admin/reflection-editor";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Alumnus } from "@/lib/types";

/** Suggestions only — the field stays free text so new ministries just work. */
const MINISTRY_HINTS = [
  "JY MEST",
  "JY Campus Kerala",
  "JY Music Ministry",
  "JY Media",
  "JY Outreach",
  "JY International",
  "Parish Ministry",
];

export function AlumniManager({ alumni }: { alumni: Alumnus[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Alumnus | "new" | null>(
    alumni.length === 0 ? "new" : null,
  );

  async function remove(a: Alumnus) {
    if (!confirm(`Remove ${a.full_name}?`)) return;
    const supabase = createClient();
    await supabase.from("alumni").delete().eq("id", a.id);
    router.refresh();
  }

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Alumni</h2>
        <button
          onClick={() => setEditing(editing === "new" ? null : "new")}
          className={editing === "new" ? "btn btn-ghost" : "btn btn-primary"}
        >
          {editing === "new" ? "Close" : "＋ Add alumnus"}
        </button>
      </div>

      {editing && (
        <AlumnusForm
          key={editing === "new" ? "new" : editing.id}
          existing={editing === "new" ? undefined : editing}
          onDone={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}

      {alumni.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          Nobody listed yet.
        </p>
      ) : (
        <ul className="grid gap-3">
          {alumni.map((a) => (
            <li key={a.id} className="card flex items-center gap-4 p-4">
              {a.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.photo_url}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-maroon-wash font-semibold text-maroon">
                  {a.full_name.slice(0, 1)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{a.full_name}</p>
                <p className="truncate text-xs text-subtle">
                  {a.ministry}
                  {a.ministry_role && ` · ${a.ministry_role}`}
                  {a.batch && ` · ${a.batch}`}
                </p>
              </div>

              <button
                onClick={() => setEditing(a)}
                className="text-sm font-semibold text-muted hover:text-maroon"
              >
                Edit
              </button>
              <button
                onClick={() => remove(a)}
                className="text-sm font-semibold text-maroon hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AlumnusForm({
  existing,
  onDone,
}: {
  existing?: Alumnus;
  onDone: () => void;
}) {
  const [name, setName] = useState(existing?.full_name ?? "");
  const [photo, setPhoto] = useState<string | null>(existing?.photo_url ?? null);
  const [batch, setBatch] = useState(existing?.batch ?? "");
  const [branch, setBranch] = useState(existing?.branch ?? "");
  const [ministry, setMinistry] = useState(existing?.ministry ?? "");
  const [role, setRole] = useState(existing?.ministry_role ?? "");
  const [location, setLocation] = useState(existing?.location ?? "");
  const [testimony, setTestimony] = useState(existing?.testimony ?? "");
  const [instagram, setInstagram] = useState(existing?.links?.Instagram ?? "");
  const [linkedin, setLinkedin] = useState(existing?.links?.LinkedIn ?? "");
  const [order, setOrder] = useState(String(existing?.sort_order ?? 100));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const links: Record<string, string> = {};
    if (instagram.trim()) links.Instagram = instagram.trim();
    if (linkedin.trim()) links.LinkedIn = linkedin.trim();

    const payload = {
      full_name: name.trim(),
      photo_url: photo,
      batch: batch.trim() || null,
      branch: branch.trim() || null,
      ministry: ministry.trim(),
      ministry_role: role.trim() || null,
      location: location.trim() || null,
      testimony: testimony.trim() || null,
      links,
      sort_order: Number(order) || 100,
    };

    const supabase = createClient();
    const { error } = existing
      ? await supabase.from("alumni").update(payload).eq("id", existing.id)
      : await supabase.from("alumni").insert(payload);

    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={submit} className="card grid gap-5 p-6">
      <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
        <MediaUpload
          folder="people/alumni"
          kind="image"
          value={photo}
          onChange={setPhoto}
          label="Photo"
        />

        <div className="grid content-start gap-5">
          <Field label="Full name" required>
            <input
              className="field"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nithin Thomas"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Batch">
              <input
                className="field"
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                placeholder="2016–20"
              />
            </Field>
            <Field label="Branch">
              <input
                className="field"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="Mechanical Engineering"
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Ministry now" required>
          <input
            className="field"
            required
            list="ministry-hints"
            value={ministry}
            onChange={(e) => setMinistry(e.target.value)}
            placeholder="JY MEST"
          />
          <datalist id="ministry-hints">
            {MINISTRY_HINTS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </Field>

        <Field label="Role there">
          <input
            className="field"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Campus Animator"
          />
        </Field>

        <Field label="Based in">
          <input
            className="field"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Kochi"
          />
        </Field>
      </div>

      <Field label="A line from them">
        <textarea
          className="field min-h-24 resize-y"
          value={testimony}
          onChange={(e) => setTestimony(e.target.value)}
          placeholder="CET is where I first said yes. Everything since has been that same yes, repeated."
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Instagram URL">
          <input
            className="field"
            type="url"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
          />
        </Field>
        <Field label="LinkedIn URL">
          <input
            className="field"
            type="url"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
          />
        </Field>
        <Field label="Sort order">
          <input
            className="field"
            type="number"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          />
        </Field>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex gap-3">
        <button
          className="btn btn-primary"
          disabled={busy || !name.trim() || !ministry.trim()}
        >
          {busy ? "Saving…" : existing ? "Save changes" : "Add to alumni"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}
