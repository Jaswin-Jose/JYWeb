import generated from "@/lib/books-data.json";
import { createClient } from "@/lib/supabase/server";

/**
 * Books come from two sources and the reader shows both:
 *
 *   BUILT-IN   compiled from Books/*.pdf by scripts/build-books.sh. Images
 *              ship in public/books/ on the CDN. Facts live in
 *              books-data.json (never hand-edit), wording in BOOK_META below.
 *
 *   UPLOADED   added by an admin at /admin/books. Pages are rendered in the
 *              uploader's browser and stored in Supabase; the row lives in
 *              public.books.
 *
 * Built-in books cost nothing to serve, so they stay as they are rather than
 * being migrated into the database.
 */
export type BookMeta = {
  title: string;
  /** Overrides the URL when the filename is wrong or ugly. */
  slug?: string;
  subtitle?: string;
  description?: string;
  author?: string;
  /** Reading order; lower comes first. */
  order: number;
};

const BOOK_META: Record<string, BookMeta> = {
  // Filename reads "The Early word", but the cover reads THE EARLY WORLD.
  // Overriding the slug keeps the URL right without renaming the source PDF.
  "the-early-word": {
    title: "The Early World",
    slug: "the-early-world",
    subtitle: "Genesis 1–11 · Book One",
    description:
      "Where it all begins. Creation and the Garden of Eden, the Flood, and Babel — retold as one unfolding story, with the threads that run from Adam to Noah to the Church drawn out along the way.",
    order: 1,
  },
  "book2-high": {
    title: "The Man Who Believed",
    slug: "the-man-who-believed",
    subtitle: "Genesis 12–19 · Book Two",
    description:
      "God speaks to one man in Haran and tells him to leave everything for a land he has never seen — and he goes. Abraham's call, his journey and his covenant, and what it costs to take God at his word.",
    order: 2,
  },
  book3: {
    title: "The LORD Will Provide",
    slug: "the-lord-will-provide",
    subtitle: "Genesis 20–22 · Book Three",
    description:
      "The promise finally arrives: Isaac is born to Abraham and Sarah in their old age. Then God asks for him back. This is the story that ends on Mount Moriah with a ram caught in a thicket, and a name for God — the LORD will provide.",
    order: 3,
  },
};

export type Book = {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  author?: string;
  order: number;
  pages: number;
  /** width / height of a page, used to size the reader before images load. */
  aspect: number;
  cover: string;
  pageUrls: string[];
  source: "built-in" | "uploaded";
  /** Only uploaded books have a row that can be edited or deleted. */
  id?: string;
};

/** Built-in images live under the *generated* slug, not the display slug. */
function pageUrl(sourceSlug: string, page: number) {
  return `/books/${sourceSlug}/page-${String(page).padStart(3, "0")}.webp`;
}

export const builtInBooks: Book[] = (
  generated as { slug: string; title: string; pages: number; aspect: number }[]
).map((entry) => {
  const meta = BOOK_META[entry.slug];
  return {
    slug: meta?.slug ?? entry.slug,
    title: meta?.title ?? entry.title.replace(/[_-]+/g, " "),
    subtitle: meta?.subtitle,
    description: meta?.description,
    author: meta?.author,
    // Unlisted books sort to the end rather than jumping the queue.
    order: meta?.order ?? 900,
    pages: entry.pages,
    aspect: entry.aspect || 0.7071,
    cover: pageUrl(entry.slug, 1),
    pageUrls: Array.from({ length: entry.pages }, (_, i) =>
      pageUrl(entry.slug, i + 1),
    ),
    source: "built-in" as const,
  };
});

type BookRow = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  author: string | null;
  order_index: number;
  pages: number;
  aspect: number;
  page_urls: string[];
};

function fromRow(row: BookRow): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? undefined,
    description: row.description ?? undefined,
    author: row.author ?? undefined,
    order: row.order_index,
    pages: row.pages,
    aspect: Number(row.aspect) || 0.7071,
    cover: row.page_urls[0],
    pageUrls: row.page_urls,
    source: "uploaded",
  };
}

/** Built-in books plus everything uploaded, in reading order. */
export async function getBooks(): Promise<Book[]> {
  let uploaded: Book[] = [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("books")
      .select("*")
      .order("order_index");
    uploaded = ((data ?? []) as unknown as BookRow[]).map(fromRow);
  } catch {
    // The books table may not exist yet (migration 002 not run). The built-in
    // books should still render rather than taking the page down.
  }

  // A built-in slug wins if an upload collides with it, since its images are
  // on the CDN and cannot be removed from the database side.
  const seen = new Set(builtInBooks.map((b) => b.slug));

  return [...builtInBooks, ...uploaded.filter((b) => !seen.has(b.slug))].sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title),
  );
}

export async function getBook(slug: string): Promise<Book | null> {
  const all = await getBooks();
  return all.find((b) => b.slug === slug) ?? null;
}
