import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/ui";
import { Avatar } from "@/components/site-header";
import { UpvoteButton } from "@/components/blog/upvote-button";
import { CommentThread } from "@/components/blog/comment-thread";
import { MediaPreview } from "@/components/media-upload";
import { YouTubeEmbed } from "@/components/blog/youtube-embed";
import { parseYouTubeId } from "@/lib/youtube";
import { createClient, getProfile } from "@/lib/supabase/server";
import { formatDate, readingTime, excerptFrom } from "@/lib/utils";
import type { Blog, BlogComment, WithAuthor } from "@/lib/types";

export const revalidate = 0;

export async function generateMetadata({ params }: PageProps<"/blogs/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("blogs")
    .select("title, excerpt, body")
    .eq("slug", slug)
    .single();

  if (!data) return { title: "Post" };
  return {
    title: data.title,
    description: data.excerpt ?? excerptFrom(data.body, 155),
  };
}

export default async function BlogPage({ params }: PageProps<"/blogs/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const profile = await getProfile();

  const { data } = await supabase
    .from("blogs")
    .select("*, author:profiles(id, full_name, avatar_url)")
    .eq("slug", slug)
    .single();

  if (!data) notFound();
  const blog = data as unknown as WithAuthor<Blog>;

  const [{ data: commentRows }, { data: myVote }] = await Promise.all([
    supabase
      .from("blog_comments")
      .select("*, author:profiles(id, full_name, avatar_url)")
      .eq("blog_id", blog.id)
      .order("created_at"),
    profile
      ? supabase
          .from("blog_votes")
          .select("blog_id")
          .eq("blog_id", blog.id)
          .eq("user_id", profile.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const comments = (commentRows ?? []) as unknown as WithAuthor<BlogComment>[];

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/blogs"
        className="text-sm font-semibold text-muted hover:text-maroon"
      >
        ← All posts
      </Link>

      <header className="mt-6 flex gap-6">
        <div className="hidden shrink-0 sm:block">
          <UpvoteButton
            blogId={blog.id}
            initialCount={blog.upvote_count}
            initialVoted={Boolean(myVote)}
            canVote={Boolean(profile)}
            size="lg"
          />
        </div>

        <div className="min-w-0">
          <span className="chip bg-gold-wash text-gold">{blog.media_type}</span>
          <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            {blog.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
            {blog.author && (
              <span className="flex items-center gap-2">
                <Avatar profile={blog.author} size={28} />
                <span className="font-semibold text-ink">
                  {blog.author.full_name}
                </span>
              </span>
            )}
            <span>·</span>
            <span>{formatDate(blog.created_at)}</span>
            {blog.body && (
              <>
                <span>·</span>
                <span>{readingTime(blog.body)} min read</span>
              </>
            )}
          </div>

          {blog.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {blog.tags.map((tag) => (
                <span key={tag} className="chip bg-sunk text-subtle">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 sm:hidden">
            <UpvoteButton
              blogId={blog.id}
              initialCount={blog.upvote_count}
              initialVoted={Boolean(myVote)}
              canVote={Boolean(profile)}
            />
          </div>
        </div>
      </header>

      {blog.media_url && blog.media_type !== "text" && (
        <div className="card mt-9 overflow-hidden">
          {blog.media_type === "video" ? (
            // Videos are YouTube links; older posts may still hold an
            // uploaded file, so fall back to the plain player for those.
            parseYouTubeId(blog.media_url) ? (
              <YouTubeEmbed
                videoId={parseYouTubeId(blog.media_url)!}
                title={blog.title}
              />
            ) : (
              <MediaPreview url={blog.media_url} kind="video" />
            )
          ) : (
            <MediaPreview
              url={blog.media_url}
              kind={blog.media_type as "image" | "audio"}
            />
          )}
        </div>
      )}

      {blog.body && <RichText text={blog.body} className="mt-9 text-[1.02rem]" />}

      <div id="comments" className="mt-14 scroll-mt-24 border-t border-line pt-10">
        <h2 className="mb-6 font-serif text-2xl font-semibold">
          {blog.comment_count === 0
            ? "No comments yet"
            : `${blog.comment_count} comment${blog.comment_count === 1 ? "" : "s"}`}
        </h2>
        <CommentThread
          blogId={blog.id}
          blogSlug={blog.slug}
          comments={comments}
          profile={profile}
        />
      </div>
    </article>
  );
}
