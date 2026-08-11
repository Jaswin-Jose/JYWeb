"use client";

import { useState } from "react";
import { formatDate } from "@/lib/utils";
import type { Notice } from "@/lib/types";

export function NoticeCard({ notice }: { notice: Notice }) {
  const [zoom, setZoom] = useState(false);

  return (
    <>
      <article
        className={`card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card ${
          notice.is_pinned ? "ring-1 ring-gold" : ""
        }`}
      >
        {notice.poster_url ? (
          <button
            onClick={() => setZoom(true)}
            className="relative block"
            aria-label={`Enlarge poster: ${notice.title}`}
          >
            {/* Posters come in every aspect ratio, so contain rather than crop —
                a cropped poster loses the date or the venue. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={notice.poster_url}
              alt={notice.title}
              loading="lazy"
              className="max-h-96 w-full bg-sunk object-contain"
            />
            {notice.is_pinned && (
              <span className="absolute left-3 top-3 chip bg-gold text-[#23180f]">
                📌 Pinned
              </span>
            )}
          </button>
        ) : (
          <div className="relative grid place-items-center bg-maroon-wash px-6 py-12">
            <span className="font-serif text-3xl text-maroon opacity-30">📣</span>
            {notice.is_pinned && (
              <span className="absolute left-3 top-3 chip bg-gold text-[#23180f]">
                📌 Pinned
              </span>
            )}
          </div>
        )}

        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-subtle">
            {formatDate(notice.published_at, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
          <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug">
            {notice.title}
          </h3>
          {notice.description && (
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
              {notice.description}
            </p>
          )}
          {notice.link_url && (
            <a
              href={notice.link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 text-sm font-semibold text-maroon hover:underline"
            >
              Open link →
            </a>
          )}
        </div>
      </article>

      {zoom && notice.poster_url && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4"
          onClick={() => setZoom(false)}
          role="dialog"
          aria-modal="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={notice.poster_url}
            alt={notice.title}
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
          />
          <button
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
