import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account-form";
import { createClient, getProfile } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { Blog } from "@/lib/types";

export const metadata = { title: "Your account" };
export const revalidate = 0;

export default async function AccountPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?next=/account");

  const supabase = await createClient();
  const { data } = await supabase
    .from("blogs")
    .select("*")
    .eq("author_id", profile.id)
    .order("created_at", { ascending: false });

  const posts = (data ?? []) as Blog[];

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="eyebrow">Your account</p>
      <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight">
        {profile.full_name}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {profile.email} · joined {formatDate(profile.created_at)}
        {profile.role === "admin" && (
          <span className="chip ml-2 bg-gold-wash text-gold">admin</span>
        )}
      </p>

      <div className="mt-9">
        <AccountForm profile={profile} />
      </div>

      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-serif text-xl font-semibold">
            Your posts ({posts.length})
          </h2>
          <Link href="/blogs/new" className="btn btn-primary !py-1.5 !text-xs">
            ＋ Write
          </Link>
        </div>

        {posts.length === 0 ? (
          <p className="card p-6 text-center text-sm text-muted">
            You haven&apos;t written anything yet.
          </p>
        ) : (
          <ul className="grid gap-2">
            {posts.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/blogs/${p.slug}`}
                  className="card flex items-center gap-4 p-4 hover:shadow-card"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.title}</p>
                    <p className="text-xs text-subtle">
                      {formatDate(p.created_at)} · ▲ {p.upvote_count} · 💬{" "}
                      {p.comment_count}
                    </p>
                  </div>
                  <span className="chip bg-sunk text-subtle">
                    {p.media_type}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
