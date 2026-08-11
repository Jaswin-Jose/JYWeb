"use client";

import { useState } from "react";
import type { TeamWithMembers } from "@/app/core-team/page";
import type { CoreTeamMember } from "@/lib/types";

export function CoreTeamBrowser({ teams }: { teams: TeamWithMembers[] }) {
  // Open on the flagged current team, falling back to the newest year.
  const [activeId, setActiveId] = useState(
    (teams.find((t) => t.is_current) ?? teams[0]).id,
  );

  const active = teams.find((t) => t.id === activeId) ?? teams[0];

  return (
    <>
      <div className="mb-9 flex flex-wrap gap-2">
        {teams.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveId(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              t.id === activeId
                ? "bg-maroon text-white"
                : "bg-sunk text-muted hover:bg-maroon-wash hover:text-maroon"
            }`}
          >
            {t.academic_year}
            {t.is_current && (
              <span className="ml-1.5 text-[0.65rem] uppercase tracking-wide opacity-80">
                current
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mb-8">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="font-serif text-2xl font-semibold">
            {active.academic_year}
          </h2>
          {active.is_current && (
            <span className="chip bg-leaf-wash text-leaf">Serving now</span>
          )}
        </div>
        {active.theme && (
          <p className="mt-2 font-serif text-lg italic text-gold">
            &ldquo;{active.theme}&rdquo;
          </p>
        )}
        {active.description && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            {active.description}
          </p>
        )}
      </div>

      {active.group_photo_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={active.group_photo_url}
          alt={`Core team ${active.academic_year}`}
          className="mb-9 w-full rounded-2xl object-cover shadow-card"
        />
      )}

      {active.members.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">
          No members recorded for this year yet.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {active.members.map((m) => (
            <li key={m.id}>
              <MemberCard member={m} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function MemberCard({ member }: { member: CoreTeamMember }) {
  return (
    <article className="card overflow-hidden text-center">
      {member.photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={member.photo_url}
          alt=""
          loading="lazy"
          className="aspect-square w-full object-cover"
        />
      ) : (
        <div className="grid aspect-square place-items-center bg-maroon-wash font-serif text-3xl font-semibold text-maroon">
          {member.full_name
            .split(" ")
            .slice(0, 2)
            .map((w) => w[0])
            .join("")}
        </div>
      )}
      <div className="p-4">
        <h3 className="font-serif font-semibold leading-tight">
          {member.full_name}
        </h3>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-gold">
          {member.position}
        </p>
        {member.branch && (
          <p className="mt-1 text-xs text-subtle">{member.branch}</p>
        )}
      </div>
    </article>
  );
}
