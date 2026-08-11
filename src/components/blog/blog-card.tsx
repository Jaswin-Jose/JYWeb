import Link from "next/link";
import { Avatar } from "@/components/site-header";
import { UpvoteButton } from "@/components/blog/upvote-button";
import { MediaPreview } from "@/components/media-upload";
import { excerptFrom, readingTime, timeAgo } from "@/lib/utils";
import { parseYouTubeId, youTubeThumbnail } from "@/lib/youtube";
import type { Blog, WithAuthor } from "@/lib/types";

const KIND_ICON: Record<string, string> = {
  text: "✍️",
  image: "🖼",
  video: "▶",
  audio: "♫",
};

export function BlogCard({
  blog,
  hasVoted,
  canVote,
}: {
  blog: WithAuthor<Blog>;
  hasVoted: boolean;
  canVote: boolean;
}) {
  // YouTube gives us a free thumbnail, so video cards need no cover upload
  // and no iframe in the feed.
  const videoId =
    blog.media_type === "video" ? parseYouTubeId(blog.media_url) : null;

  const preview =
    blog.cover_url ??
    (blog.media_type === "image" ? blog.media_url : null) ??
    (videoId ? youTubeThumbnail(videoId) : null);

  return (
    <article className="card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card">
      <Link href={`/blogs/${blog.slug}`} className="group">
        {preview ? (
          <span className="relative block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt=""
              loading="lazy"
              className="h-44 w-full object-cover"
            />
            {videoId && (
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-black/65 backdrop-blur">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </span>
            )}
          </span>
        ) : blog.media_type === "video" && blog.media_url ? (
          <MediaPreview url={blog.media_url} kind="video" className="h-44 object-cover" />
        ) : blog.media_type === "audio" ? (
          <div className="grid h-44 place-items-center bg-gold-wash text-4xl text-gold opacity-60">
            ♫
          </div>
        ) : (
          <div className="grid h-44 place-items-center bg-sunk px-6">
            <p className="line-clamp-4 text-center font-serif italic leading-relaxed text-subtle">
              {excerptFrom(blog.body, 130)}
            </p>
          </div>
        )}

        <div className="p-5 pb-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="chip bg-gold-wash text-gold">
              {KIND_ICON[blog.media_type]} {blog.media_type}
            </span>
            <span className="text-xs text-subtle">
              {readingTime(blog.body)} min read
            </span>
          </div>

          <h3 className="font-serif text-lg font-semibold leading-snug transition-colors group-hover:text-maroon">
            {blog.title}
          </h3>

          {(blog.excerpt || blog.body) && (
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
              {blog.excerpt || excerptFrom(blog.body)}
            </p>
          )}
        </div>
      </Link>

      <div className="mt-auto flex items-center gap-3 border-t border-line px-5 py-3">
        {blog.author && (
          <>
            <Avatar profile={blog.author} size={24} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-semibold">
                {blog.author.full_name}
              </p>
              <p className="text-[0.7rem] text-subtle">
                {timeAgo(blog.created_at)}
              </p>
            </div>
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Link
            href={`/blogs/${blog.slug}#comments`}
            className="chip bg-sunk text-muted hover:text-maroon"
          >
            💬 {blog.comment_count}
          </Link>
          <UpvoteButton
            blogId={blog.id}
            initialCount={blog.upvote_count}
            initialVoted={hasVoted}
            canVote={canVote}
          />
        </div>
      </div>
    </article>
  );
}
