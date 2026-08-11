import Link from "next/link";
import { BookUploader } from "@/components/admin/book-uploader";
import { BookList } from "@/components/admin/book-list";
import { getProfile } from "@/lib/supabase/server";
import { getBooks } from "@/lib/books";

export const metadata = { title: "Books · Admin" };
export const revalidate = 0;

export default async function AdminBooks() {
  const profile = await getProfile();
  const books = await getBooks();
  const nextOrder =
    books.reduce((max, b) => Math.max(max, b.order), 0) + 1;

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Books</h2>
        <Link href="/books" className="btn btn-ghost !py-1.5 !text-xs">
          View the shelf →
        </Link>
      </div>

      <BookUploader adminId={profile!.id} nextOrder={nextOrder} />

      <BookList books={books} />
    </div>
  );
}
