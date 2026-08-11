import Link from "next/link";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { getBooks } from "@/lib/books";

export const metadata = {
  title: "Books",
  description:
    "Read our booklets and Scripture companions online, page by page.",
};

export const revalidate = 60;

export default async function BooksPage() {
  const books = await getBooks();
  return (
    <>
      <PageHeader
        eyebrow="Read with us"
        title="Books"
        lead="Our booklets and Scripture companions, readable right here — no download, no app. Turn the pages like the real thing."
      />

      <Section>
        {books.length === 0 ? (
          <EmptyState
            icon="📖"
            title="No books yet"
            body="Drop a PDF into the Books folder and run ./scripts/build-books.sh"
          />
        ) : (
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <li key={book.slug}>
                <Link
                  href={`/books/${book.slug}`}
                  className="group block"
                >
                  {/* Slight lift and a spine shadow so it reads as a book
                      rather than a flat thumbnail. */}
                  <div className="relative overflow-hidden rounded-lg shadow-card transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:shadow-float">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={book.cover}
                      alt={`Cover of ${book.title}`}
                      loading="lazy"
                      className="w-full bg-white object-contain"
                      style={{ aspectRatio: `${book.aspect} / 1` }}
                    />
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/25 to-transparent"
                    />
                  </div>

                  <div className="mt-4">
                    <h2 className="font-serif text-lg font-semibold leading-snug transition-colors group-hover:text-maroon">
                      {book.title}
                    </h2>
                    {book.subtitle && (
                      <p className="mt-0.5 text-sm text-gold">{book.subtitle}</p>
                    )}
                    {book.description && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
                        {book.description}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-subtle">
                      {book.pages} pages
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
