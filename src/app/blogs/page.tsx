import Link from "next/link";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { BlogCard } from "@/components/blog/blog-card";
import { createClient, getProfile } from "@/lib/supabase/server";
import type { Blog, MediaType, WithAuthor } from "@/lib/types";

export const metadata = {
  title: "Blogs",
  description:
    "Testimonies, thoughts, songs and videos from the Jesus Youth CET community.",
};

export const revalidate = 30;

const SORTS = {
  new: { label: "Newest", column: "created_at" },
  top: { label: "Most upvoted", column: "upvote_count" },
  discussed: { label: "Most discussed", column: "comment_count" },
} as const;

type SortKey = keyof typeof SORTS;

const MEDIA_TYPES: MediaType[] = ["text", "image", "video", "audio"];

function isMediaType(value: unknown): value is MediaType {
  return typeof value === "string" && MEDIA_TYPES.includes(value as MediaType);
}

export default async function BlogsPage({ searchParams }: PageProps<"/blogs">) {
  const params = await searchParams;
  const sortParam = typeof params.sort === "string" ? params.sort : "new";
  const sort: SortKey = sortParam in SORTS ? (sortParam as SortKey) : "new";

  // Bind first: a type guard narrows a local, not a property of the params bag.
  const rawKind = params.kind;
  const kind: MediaType | null = isMediaType(rawKind) ? rawKind : null;

  const supabase = await createClient();
  const profile = await getProfile();

  let query = supabase
    .from("blogs")
    .select("*, author:profiles(id, full_name, avatar_url)")
    .eq("status", "published");

  if (kind) query = query.eq("media_type", kind);

  const { data } = await query
    .order(SORTS[sort].column, { ascending: false })
    .limit(60);

  const blogs = (data ?? []) as unknown as WithAuthor<Blog>[];

  // Which of these has the reader already upvoted?
  let votedIds: string[] = [];
  if (profile && blogs.length) {
    const { data: votes } = await supabase
      .from("blog_votes")
      .select("blog_id")
      .eq("user_id", profile.id)
      .in(
        "blog_id",
        blogs.map((b) => b.id),
      );
    votedIds = (votes ?? []).map((v) => v.blog_id);
  }

  return (
    <>
      <PageHeader
        eyebrow="In your own words"
        title="Blogs"
        lead="Testimonies, reflections, poems, songs and clips — from anyone in the community. Write in text, or post an image, a video or an audio recording."
        action={
          profile ? (
            <Link href="/blogs/new" className="btn btn-primary">
              ＋ Write a post
            </Link>
          ) : (
            <Link href="/login?next=/blogs/new" className="btn btn-primary">
              Sign in to post
            </Link>
          )
        }
      />

      <Section>
        <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex gap-1.5">
            {(Object.keys(SORTS) as SortKey[]).map((key) => (
              <FilterLink
                key={key}
                href={{ sort: key, kind }}
                active={sort === key}
              >
                {SORTS[key].label}
              </FilterLink>
            ))}
          </div>

          <div className="flex gap-1.5">
            <FilterLink href={{ sort, kind: null }} active={!kind}>
              All
            </FilterLink>
            {(["text", "image", "video", "audio"] as const).map((k) => (
              <FilterLink key={k} href={{ sort, kind: k }} active={kind === k}>
                {k}
              </FilterLink>
            ))}
          </div>
        </div>

        {blogs.length === 0 ? (
          <EmptyState
            icon="✍️"
            title={kind ? `No ${kind} posts yet` : "No posts yet"}
            body="Be the first to write something for the community."
            action={
              <Link href="/blogs/new" className="btn btn-primary">
                Write the first post
              </Link>
            }
          />
        ) : (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blogs.map((b) => (
              <li key={b.id}>
                <BlogCard
                  blog={b}
                  hasVoted={votedIds.includes(b.id)}
                  canVote={Boolean(profile)}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: { sort: string; kind: string | null };
  active: boolean;
  children: React.ReactNode;
}) {
  const qs = new URLSearchParams({ sort: href.sort });
  if (href.kind) qs.set("kind", href.kind);

  return (
    <Link
      href={`/blogs?${qs}`}
      scroll={false}
      className={`chip capitalize transition-colors ${
        active
          ? "bg-maroon text-white"
          : "bg-sunk text-muted hover:bg-maroon-wash hover:text-maroon"
      }`}
    >
      {children}
    </Link>
  );
}
