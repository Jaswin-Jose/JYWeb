import Link from "next/link";
import { notFound } from "next/navigation";
import { Flipbook } from "@/components/books/flipbook";
import { getBook } from "@/lib/books";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/books/[slug]">) {
  const { slug } = await params;
  const book = await getBook(slug);
  if (!book) return { title: "Book" };

  return {
    title: book.title,
    description: book.description ?? `Read ${book.title} online.`,
    openGraph: { images: [book.cover] },
  };
}

export default async function BookPage({ params }: PageProps<"/books/[slug]">) {
  const { slug } = await params;
  const book = await getBook(slug);
  if (!book) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/books"
        className="text-sm font-semibold text-muted hover:text-maroon"
      >
        ← All books
      </Link>

      <header className="mb-7 mt-5 text-center">
        <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
          {book.title}
        </h1>
        {book.subtitle && (
          <p className="mt-1 text-sm text-gold">{book.subtitle}</p>
        )}
        {book.author && (
          <p className="mt-1 text-sm text-muted">{book.author}</p>
        )}
      </header>

      <Flipbook book={book} />

      {book.description && (
        <p className="mx-auto mt-10 max-w-xl text-center text-sm leading-relaxed text-muted">
          {book.description}
        </p>
      )}
    </div>
  );
}
