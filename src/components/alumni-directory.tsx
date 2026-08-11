"use client";

import { useMemo, useState } from "react";
import type { Alumnus } from "@/lib/types";

export function AlumniDirectory({ alumni }: { alumni: Alumnus[] }) {
  const [ministry, setMinistry] = useState<string>("all");
  const [query, setQuery] = useState("");

  const ministries = useMemo(
    () => Array.from(new Set(alumni.map((a) => a.ministry))).sort(),
    [alumni],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alumni.filter((a) => {
      if (ministry !== "all" && a.ministry !== ministry) return false;
      if (!q) return true;
      return [a.full_name, a.ministry, a.ministry_role, a.branch, a.location]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(q));
    });
  }, [alumni, ministry, query]);

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <input
          className="field max-w-64"
          placeholder="Search by name, ministry, batch…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          <Chip active={ministry === "all"} onClick={() => setMinistry("all")}>
            All ({alumni.length})
          </Chip>
          {ministries.map((m) => (
            <Chip
              key={m}
              active={ministry === m}
              onClick={() => setMinistry(m)}
            >
              {m} ({alumni.filter((a) => a.ministry === m).length})
            </Chip>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted">
          Nobody matches that search.
        </p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => (
            <li key={a.id}>
              <AlumnusCard alumnus={a} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`chip transition-colors ${
        active
          ? "bg-maroon text-white"
          : "bg-sunk text-muted hover:bg-maroon-wash hover:text-maroon"
      }`}
    >
      {children}
    </button>
  );
}

function AlumnusCard({ alumnus }: { alumnus: Alumnus }) {
  const links = Object.entries(alumnus.links ?? {});

  return (
    <article className="card flex h-full flex-col p-5">
      <div className="flex items-start gap-4">
        {alumnus.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={alumnus.photo_url}
            alt=""
            loading="lazy"
            className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-gold-wash"
          />
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-maroon-wash font-serif text-xl font-semibold text-maroon">
            {alumnus.full_name.slice(0, 1)}
          </div>
        )}

        <div className="min-w-0">
          <h3 className="font-serif text-lg font-semibold leading-tight">
            {alumnus.full_name}
          </h3>
          <p className="mt-1 text-sm font-semibold text-maroon">
            {alumnus.ministry}
          </p>
          {alumnus.ministry_role && (
            <p className="text-sm text-muted">{alumnus.ministry_role}</p>
          )}
        </div>
      </div>

      <dl className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-subtle">
        {alumnus.batch && (
          <div>
            <dt className="inline font-semibold">Batch </dt>
            <dd className="inline">{alumnus.batch}</dd>
          </div>
        )}
        {alumnus.branch && (
          <div>
            <dt className="inline font-semibold">Branch </dt>
            <dd className="inline">{alumnus.branch}</dd>
          </div>
        )}
        {alumnus.location && (
          <div>
            <dt className="inline font-semibold">Now in </dt>
            <dd className="inline">{alumnus.location}</dd>
          </div>
        )}
      </dl>

      {alumnus.testimony && (
        <p className="mt-4 flex-1 border-l-2 border-gold pl-3 text-sm italic leading-relaxed text-muted">
          &ldquo;{alumnus.testimony}&rdquo;
        </p>
      )}

      {links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
          {links.map(([label, url]) => (
            <a
              key={label}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="chip bg-sunk text-muted hover:text-maroon"
            >
              {label}
            </a>
          ))}
        </div>
      )}
    </article>
  );
}
