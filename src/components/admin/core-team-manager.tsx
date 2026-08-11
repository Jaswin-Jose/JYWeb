"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MediaUpload } from "@/components/media-upload";
import { Field } from "@/components/admin/reflection-editor";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { CoreTeam, CoreTeamMember } from "@/lib/types";

const POSITIONS = [
  "Coordinator",
  "Joint Coordinator",
  "Animator",
  "Treasurer",
  "Prayer Coordinator",
  "Word Coordinator",
  "Outreach Coordinator",
  "Media Coordinator",
  "Music Coordinator",
  "Core Member",
];

export function CoreTeamManager({
  teams,
  members,
}: {
  teams: CoreTeam[];
  members: CoreTeamMember[];
}) {
  const router = useRouter();
  const [activeId, setActiveId] = useState<string | null>(teams[0]?.id ?? null);
  const [showTeamForm, setShowTeamForm] = useState(teams.length === 0);
  const [error, setError] = useState<string | null>(null);

  const active = teams.find((t) => t.id === activeId) ?? null;
  const activeMembers = members.filter((m) => m.team_id === activeId);

  async function makeCurrent(team: CoreTeam) {
    setError(null);
    const supabase = createClient();

    // A partial unique index allows only one is_current row, so the old
    // current team has to be cleared before the new one is set.
    const previous = teams.find((t) => t.is_current && t.id !== team.id);
    if (previous) {
      const { error } = await supabase
        .from("core_teams")
        .update({ is_current: false })
        .eq("id", previous.id);
      if (error) {
        setError(error.message);
        return;
      }
    }

    const { error } = await supabase
      .from("core_teams")
      .update({ is_current: true })
      .eq("id", team.id);

    if (error) setError(error.message);
    router.refresh();
  }

  async function removeTeam(team: CoreTeam) {
    if (
      !confirm(
        `Delete the ${team.academic_year} team and all its members? This cannot be undone.`,
      )
    )
      return;
    const supabase = createClient();
    await supabase.from("core_teams").delete().eq("id", team.id);
    setActiveId(null);
    router.refresh();
  }

  async function removeMember(member: CoreTeamMember) {
    if (!confirm(`Remove ${member.full_name}?`)) return;
    const supabase = createClient();
    await supabase.from("core_team_members").delete().eq("id", member.id);
    router.refresh();
  }

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Core teams</h2>
        <button
          onClick={() => setShowTeamForm((v) => !v)}
          className={showTeamForm ? "btn btn-ghost" : "btn btn-primary"}
        >
          {showTeamForm ? "Close" : "＋ New year"}
        </button>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      {showTeamForm && (
        <TeamForm
          onDone={() => {
            setShowTeamForm(false);
            router.refresh();
          }}
        />
      )}

      {teams.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            {teams.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveId(t.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  t.id === activeId
                    ? "bg-maroon text-white"
                    : "bg-sunk text-muted hover:text-maroon"
                }`}
              >
                {t.academic_year}
                {t.is_current && " ★"}
              </button>
            ))}
          </div>

          {active && (
            <div className="grid gap-6">
              <div className="card flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{active.academic_year}</p>
                  <p className="text-xs text-subtle">
                    {activeMembers.length} member
                    {activeMembers.length === 1 ? "" : "s"}
                    {active.theme && ` · "${active.theme}"`}
                  </p>
                </div>
                {!active.is_current && (
                  <button
                    onClick={() => makeCurrent(active)}
                    className="chip bg-sunk text-muted hover:text-leaf"
                  >
                    Make current
                  </button>
                )}
                {active.is_current && (
                  <span className="chip bg-leaf-wash text-leaf">★ Current</span>
                )}
                <button
                  onClick={() => removeTeam(active)}
                  className="text-sm font-semibold text-maroon hover:underline"
                >
                  Delete year
                </button>
              </div>

              <MemberForm teamId={active.id} onDone={() => router.refresh()} />

              {activeMembers.length > 0 && (
                <ul className="grid gap-3">
                  {activeMembers.map((m) => (
                    <li key={m.id} className="card flex items-center gap-4 p-3">
                      {m.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.photo_url}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-maroon-wash text-sm font-semibold text-maroon">
                          {m.full_name.slice(0, 1)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{m.full_name}</p>
                        <p className="text-xs text-subtle">
                          {m.position}
                          {m.branch && ` · ${m.branch}`}
                        </p>
                      </div>
                      <button
                        onClick={() => removeMember(m)}
                        className="text-sm font-semibold text-maroon hover:underline"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TeamForm({ onDone }: { onDone: () => void }) {
  const [year, setYear] = useState("");
  const [theme, setTheme] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.from("core_teams").insert({
      academic_year: year.trim(),
      theme: theme.trim() || null,
      description: description.trim() || null,
      group_photo_url: photo,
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
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Academic year" required>
          <input
            className="field"
            required
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="2025–26"
          />
        </Field>
        <Field label="Theme or verse">
          <input
            className="field"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Rooted and built up in him"
          />
        </Field>
      </div>

      <Field label="About this year">
        <textarea
          className="field min-h-24 resize-y"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>

      <MediaUpload
        folder="people/teams"
        kind="image"
        value={photo}
        onChange={setPhoto}
        label="Group photo"
      />

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex gap-3">
        <button className="btn btn-primary" disabled={busy || !year.trim()}>
          {busy ? "Saving…" : "Add year"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}

function MemberForm({
  teamId,
  onDone,
}: {
  teamId: string;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [position, setPosition] = useState(POSITIONS[0]);
  const [branch, setBranch] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [order, setOrder] = useState("100");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.from("core_team_members").insert({
      team_id: teamId,
      full_name: name.trim(),
      position,
      branch: branch.trim() || null,
      photo_url: photo,
      sort_order: Number(order) || 100,
    });

    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }

    setName("");
    setBranch("");
    setPhoto(null);
    onDone();
  }

  return (
    <form onSubmit={submit} className="card grid gap-5 p-6">
      <h3 className="font-serif font-semibold">Add a member</h3>

      <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
        <MediaUpload
          folder="people/teams"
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
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Position" required>
              <select
                className="field"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              >
                {POSITIONS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Branch">
              <input
                className="field"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="Civil"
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
        </div>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <button className="btn btn-primary justify-self-start" disabled={busy || !name.trim()}>
        {busy ? "Adding…" : "Add member"}
      </button>
    </form>
  );
}
