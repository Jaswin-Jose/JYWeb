"use client";

import { useCallback, useEffect, useState } from "react";

export function PhotoGallery({ photos }: { photos: string[] }) {
  const [open, setOpen] = useState<number | null>(null);

  const move = useCallback(
    (delta: number) =>
      setOpen((i) =>
        i === null ? null : (i + delta + photos.length) % photos.length,
      ),
    [photos.length],
  );

  useEffect(() => {
    if (open === null) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    }

    window.addEventListener("keydown", onKey);
    // Stop the page behind the lightbox from scrolling.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, move]);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((url, i) => (
          <button
            key={url}
            onClick={() => setOpen(i)}
            className="overflow-hidden rounded-xl"
            aria-label={`Open photo ${i + 1} of ${photos.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt=""
              loading="lazy"
              className="aspect-[4/3] w-full object-cover transition-transform duration-300 hover:scale-105"
            />
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4"
          onClick={() => setOpen(null)}
          role="dialog"
          aria-modal="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[open]}
            alt=""
            className="max-h-[85vh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            onClick={() => setOpen(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white"
            aria-label="Close"
          >
            ✕
          </button>

          {photos.length > 1 && (
            <>
              <NavButton side="left" onClick={() => move(-1)} />
              <NavButton side="right" onClick={() => move(1)} />
              <p className="absolute bottom-5 text-sm tabular-nums text-white/70">
                {open + 1} / {photos.length}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}

function NavButton({
  side,
  onClick,
}: {
  side: "left" | "right";
  onClick: () => void;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`absolute ${side === "left" ? "left-4" : "right-4"} top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-3.5 py-2.5 text-lg text-white`}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
    >
      {side === "left" ? "‹" : "›"}
    </button>
  );
}
