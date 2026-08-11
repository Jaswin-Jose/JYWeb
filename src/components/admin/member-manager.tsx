"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/site-header";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import type { Profile, Role } from "@/lib/types";

export function MemberManager({
  members,
  currentUserId,
}: {
  members: Profile[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const admins = members.filter((m) => m.role === "admin");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => m.full_name.toLowerCase().includes(q));
  }, [members, query]);

  async function setRole(member: Profile, role: Role) {
    // Locking everyone out of the admin area is unrecoverable from the UI,
    // so refuse to remove the last admin.
    if (role === "member" && member.role === "admin" && admins.length === 1) {
      setError("You can't remove the only admin. Promote someone else first.");
      return;
    }

    setBusyId(member.id);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", member.id);

    setBusyId(null);
    if (error) {
      setError(error.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">
          Members{" "}
          <span className="text-sm font-normal text-subtle">
            ({members.length}, {admins.length} admin)
          </span>
        </h2>
        <input
          className="field max-w-64"
          placeholder="Search by name…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <p className="text-sm text-muted">
        Admins can post reflections, pin notices, edit daily prayers, manage
        alumni and core teams, and moderate the prayer wall.
      </p>

      {error && <ErrorNote>{error}</ErrorNote>}

      <ul className="grid gap-3">
        {shown.map((m) => (
          <li
            key={m.id}
            className={`card flex items-center gap-4 p-4 ${busyId === m.id ? "opacity-50" : ""}`}
          >
            <Avatar profile={m} size={40} />

            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {m.full_name}
                {m.id === currentUserId && (
                  <span className="ml-2 text-xs font-normal text-subtle">
                    (you)
                  </span>
                )}
              </p>
              <p className="text-xs text-subtle">
                Joined {formatDate(m.created_at)}
                {m.batch && ` · ${m.batch}`}
              </p>
            </div>

            <span
              className={`chip ${m.role === "admin" ? "bg-gold-wash text-gold" : "bg-sunk text-muted"}`}
            >
              {m.role}
            </span>

            <button
              onClick={() => setRole(m, m.role === "admin" ? "member" : "admin")}
              disabled={busyId === m.id}
              className="text-sm font-semibold text-muted hover:text-maroon"
            >
              {m.role === "admin" ? "Make member" : "Make admin"}
            </button>
          </li>
        ))}
      </ul>

      {shown.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">
          Nobody matches that search.
        </p>
      )}
    </div>
  );
}
