"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  forwardRef,
} from "react";
import HTMLFlipBook from "react-pageflip";
import type { Book } from "@/lib/books";

/**
 * Page-turning reader.
 *
 * Two spreads either side of the current page are loaded eagerly and the rest
 * lazily, so opening a book costs ~2 images rather than all 18. Phones get a
 * single page (a two-page spread at that width is unreadable); anything wider
 * gets the real book spread.
 */

// react-pageflip needs real DOM elements as children, so each page is a
// forwardRef component rather than a plain function.
const Page = forwardRef<
  HTMLDivElement,
  { src: string; index: number; priority: boolean; label: string }
>(function Page({ src, index, priority, label }, ref) {
  return (
    <div ref={ref} className="bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${label}, page ${index + 1}`}
        loading={priority ? "eager" : "lazy"}
        draggable={false}
        className="h-full w-full select-none object-contain"
      />
    </div>
  );
});

type FlipApi = {
  pageFlip: () => {
    flipNext: () => void;
    flipPrev: () => void;
    turnToPage: (page: number) => void;
  };
};

export function Flipbook({ book }: { book: Book }) {
  const flip = useRef<FlipApi | null>(null);
  const shell = useRef<HTMLDivElement>(null);

  const [page, setPage] = useState(0);
  const [single, setSingle] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);

  // Size the book to the viewport, keeping the PDF's own page proportions.
  useEffect(() => {
    function measure() {
      const el = shell.current;
      if (!el) return;

      const isSingle = window.innerWidth < 768;
      const available = el.clientWidth;

      // Leave room for the header, title and the pager beneath the book —
      // the controls have to stay on screen without scrolling.
      const maxH = Math.max(320, window.innerHeight - 330);
      const perPage = isSingle ? available : available / 2;

      let w = perPage;
      let h = w / book.aspect;
      if (h > maxH) {
        h = maxH;
        w = h * book.aspect;
      }

      setSingle(isSingle);
      setSize({ w: Math.floor(w), h: Math.floor(h) });
      setReady(true);
    }

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [book.aspect]);

  const next = useCallback(() => flip.current?.pageFlip()?.flipNext(), []);
  const prev = useCallback(() => flip.current?.pageFlip()?.flipPrev(), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  // The front and back covers display on their own rather than as a spread.
  const coverAlone = page === 0 || page === book.pages - 1;

  // `page` is the index of the leftmost visible page. Report real page
  // numbers ("2–3 of 25") rather than spread counts — a reader comparing
  // against the printed book cares about the former.
  const showingTwo = !single && !coverAlone;
  const firstShown = page + 1;
  const lastShown = Math.min(
    showingTwo ? page + 2 : firstShown,
    book.pages,
  );
  const label =
    firstShown === lastShown
      ? `Page ${firstShown} of ${book.pages}`
      : `Pages ${firstShown}–${lastShown} of ${book.pages}`;

  return (
    <div className="grid gap-5">
      <div ref={shell} className="w-full">
        {ready && size.w > 0 && (
          <div
            className="flex justify-center transition-transform duration-500"
            style={{
              // With showCover, a lone cover renders in the right half of a
              // two-page frame, leaving a hole on the left. Nudging the whole
              // book across centres it, and the transition makes opening the
              // book feel like part of the page turn.
              transform:
                !single && coverAlone
                  ? `translateX(-${Math.floor(size.w / 2)}px)`
                  : undefined,
            }}
          >
            {/* @ts-expect-error — react-pageflip ships loose prop types */}
            <HTMLFlipBook
              ref={flip}
              width={size.w}
              height={size.h}
              size="fixed"
              minWidth={200}
              maxWidth={1200}
              minHeight={300}
              maxHeight={1600}
              showCover
              usePortrait={single}
              mobileScrollSupport
              maxShadowOpacity={0.35}
              flippingTime={700}
              drawShadow
              className="jy-flipbook"
              onFlip={(e: { data: number }) => setPage(e.data)}
              style={{}}
            >
              {book.pageUrls.map((src, i) => (
                <Page
                  key={src}
                  src={src}
                  index={i}
                  label={book.title}
                  // Current spread ± one, so turning feels instant.
                  priority={Math.abs(i - page) <= 3}
                />
              ))}
            </HTMLFlipBook>
          </div>
        )}

        {!ready && (
          <div
            className="mx-auto w-full max-w-3xl animate-pulse rounded-xl bg-sunk"
            style={{ aspectRatio: `${book.aspect * 2} / 1` }}
          />
        )}
      </div>

      <div className="flex items-center justify-center gap-4">
        <button
          onClick={prev}
          disabled={page === 0}
          className="btn btn-ghost !px-4"
          aria-label="Previous page"
        >
          ‹
        </button>

        <span className="min-w-44 text-center text-sm tabular-nums text-muted">
          {label}
        </span>

        <button
          onClick={next}
          disabled={page >= book.pages - 1}
          className="btn btn-ghost !px-4"
          aria-label="Next page"
        >
          ›
        </button>
      </div>

      <p className="text-center text-xs text-subtle">
        Drag a page corner, or use the ← → arrow keys.
      </p>
    </div>
  );
}
