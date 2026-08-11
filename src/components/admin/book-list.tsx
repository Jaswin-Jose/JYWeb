"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Book } from "@/lib/books";

export function BookList({ books }: { books: Book[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(book: Book) {
    if (!book.id) return;
    if (
      !confirm(
        `Delete “${book.title}” and its ${book.pages} page images? This cannot be undone.`,
      )
    )
      return;

    setBusyId(book.id);
    setError(null);
    const supabase = createClient();

    // Storage first: losing the row while the images linger would orphan
    // them with no way to find them again from the UI.
    const paths = book.pageUrls
      .map((url) => url.split("/jy-media/")[1])
      .filter(Boolean);

    if (paths.length) {
      const { error: storageError } = await supabase.storage
        .from("jy-media")
        .remove(paths);
      if (storageError) {
        setError(`Could not remove the images: ${storageError.message}`);
        setBusyId(null);
        return;
      }
    }

    const { error: rowError } = await supabase
      .from("books")
      .delete()
      .eq("id", book.id);

    setBusyId(null);
    if (rowError) {
      setError(rowError.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid gap-4">
      <h3 className="font-serif text-lg font-semibold">
        On the shelf{" "}
        <span className="text-sm font-normal text-subtle">
          ({books.length})
        </span>
      </h3>

      {error && <ErrorNote>{error}</ErrorNote>}

      <ul className="grid gap-3">
        {books.map((book) => (
          <li
            key={book.slug}
            className={`card flex items-center gap-4 p-4 ${busyId === book.id ? "opacity-50" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={book.cover}
              alt=""
              className="h-16 w-11 shrink-0 rounded object-cover shadow-soft"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{book.title}</p>
              <p className="truncate text-xs text-subtle">
                {book.subtitle ? `${book.subtitle} · ` : ""}
                {book.pages} pages · order {book.order}
              </p>
            </div>

            <span
              className={`chip ${
                book.source === "built-in"
                  ? "bg-gold-wash text-gold"
                  : "bg-leaf-wash text-leaf"
              }`}
            >
              {book.source === "built-in" ? "built in" : "uploaded"}
            </span>

            <Link
              href={`/books/${book.slug}`}
              className="text-sm font-semibold text-muted hover:text-maroon"
            >
              Open
            </Link>

            {book.source === "uploaded" ? (
              <button
                onClick={() => remove(book)}
                disabled={busyId === book.id}
                className="text-sm font-semibold text-maroon hover:underline"
              >
                Delete
              </button>
            ) : (
              <span
                className="text-sm text-subtle"
                title="Compiled from Books/*.pdf — edit src/lib/books.ts and redeploy"
              >
                in code
              </span>
            )}
          </li>
        ))}
      </ul>

      {books.length === 0 && (
        <p className="py-6 text-center text-sm text-muted">
          No books yet — upload one above.
        </p>
      )}
    </div>
  );
}
