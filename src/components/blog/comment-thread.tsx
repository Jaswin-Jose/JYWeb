"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/site-header";
import { ErrorNote } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/utils";
import type { BlogComment, Profile, WithAuthor } from "@/lib/types";

type Node = WithAuthor<BlogComment> & { replies: Node[] };

/** Flat rows → a one-level-deep reply tree. */
function toTree(comments: WithAuthor<BlogComment>[]): Node[] {
  const byId = new Map<string, Node>();
  comments.forEach((c) => byId.set(c.id, { ...c, replies: [] }));

  const roots: Node[] = [];
  byId.forEach((node) => {
    const parent = node.parent_id ? byId.get(node.parent_id) : null;
    if (parent) parent.replies.push(node);
    else roots.push(node);
  });

  return roots;
}

export function CommentThread({
  blogId,
  blogSlug,
  comments,
  profile,
}: {
  blogId: string;
  blogSlug: string;
  comments: WithAuthor<BlogComment>[];
  profile: (Profile & { email: string | null }) | null;
}) {
  const tree = toTree(comments);

  return (
    <div className="grid gap-8">
      {profile ? (
        <CommentBox blogId={blogId} profile={profile} />
      ) : (
        <div className="card p-5 text-center">
          <p className="text-sm text-muted">
            <Link
              href={`/login?next=/blogs/${blogSlug}`}
              className="font-semibold text-maroon hover:underline"
            >
              Sign in
            </Link>{" "}
            to join the conversation.
          </p>
        </div>
      )}

      {tree.length > 0 && (
        <ul className="grid gap-6">
          {tree.map((node) => (
            <li key={node.id}>
              <Comment node={node} blogId={blogId} profile={profile} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Comment({
  node,
  blogId,
  profile,
  depth = 0,
}: {
  node: Node;
  blogId: string;
  profile: (Profile & { email: string | null }) | null;
  depth?: number;
}) {
  const router = useRouter();
  const [replying, setReplying] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const mine = profile?.id === node.author_id;
  const canModerate = mine || profile?.role === "admin";

  async function remove() {
    if (!confirm("Delete this comment?")) return;
    setDeleting(true);
    const supabase = createClient();
    await supabase.from("blog_comments").delete().eq("id", node.id);
    router.refresh();
  }

  return (
    <div className={deleting ? "opacity-50" : ""}>
      <div className="flex gap-3">
        {node.author && <Avatar profile={node.author} size={34} />}

        <div className="min-w-0 flex-1">
          <div className="card px-4 py-3">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-sm font-semibold">
                {node.author?.full_name ?? "Someone"}
              </span>
              <span className="text-xs text-subtle">
                {timeAgo(node.created_at)}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
              {node.body}
            </p>
          </div>

          <div className="mt-1.5 flex gap-4 px-1">
            {/* Only one level of nesting — deeper threads get unreadable on
                a phone, so replies to replies attach to the same parent. */}
            {profile && depth < 1 && (
              <button
                onClick={() => setReplying((v) => !v)}
                className="text-xs font-semibold text-subtle hover:text-maroon"
              >
                {replying ? "Cancel" : "Reply"}
              </button>
            )}
            {canModerate && (
              <button
                onClick={remove}
                disabled={deleting}
                className="text-xs font-semibold text-subtle hover:text-maroon"
              >
                Delete
              </button>
            )}
          </div>

          {replying && profile && (
            <div className="mt-3">
              <CommentBox
                blogId={blogId}
                profile={profile}
                parentId={node.id}
                compact
                onDone={() => setReplying(false)}
              />
            </div>
          )}

          {node.replies.length > 0 && (
            <ul className="mt-4 grid gap-4 border-l-2 border-line pl-4">
              {node.replies.map((child) => (
                <li key={child.id}>
                  <Comment
                    node={child}
                    blogId={blogId}
                    profile={profile}
                    depth={depth + 1}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function CommentBox({
  blogId,
  profile,
  parentId = null,
  compact = false,
  onDone,
}: {
  blogId: string;
  profile: Profile;
  parentId?: string | null;
  compact?: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;

    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.from("blog_comments").insert({
      blog_id: blogId,
      author_id: profile.id,
      parent_id: parentId,
      body: body.trim(),
    });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    setBody("");
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex gap-3">
      {!compact && <Avatar profile={profile} size={34} />}
      <div className="flex-1 grid gap-2">
        <textarea
          className="field resize-y"
          rows={compact ? 2 : 3}
          maxLength={4000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={parentId ? "Write a reply…" : "Share a thought…"}
        />
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="flex gap-2">
          <button
            className="btn btn-primary !py-1.5 !text-xs"
            disabled={busy || !body.trim()}
          >
            {busy ? "Posting…" : parentId ? "Reply" : "Comment"}
          </button>
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="btn btn-ghost !py-1.5 !text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
