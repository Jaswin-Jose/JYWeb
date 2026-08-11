"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function UpvoteButton({
  blogId,
  initialCount,
  initialVoted,
  canVote,
  size = "sm",
}: {
  blogId: string;
  initialCount: number;
  initialVoted: boolean;
  canVote: boolean;
  size?: "sm" | "lg";
}) {
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [voted, setVoted] = useState(initialVoted);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    if (!canVote) {
      router.push(`/login?next=/blogs`);
      return;
    }

    setBusy(true);
    const next = !voted;

    // Optimistic; rolled back below if the write fails.
    setVoted(next);
    setCount((c) => c + (next ? 1 : -1));

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setVoted(!next);
      setCount((c) => c + (next ? -1 : 1));
      setBusy(false);
      router.push("/login?next=/blogs");
      return;
    }

    const { error } = next
      ? await supabase
          .from("blog_votes")
          .insert({ blog_id: blogId, user_id: user.id })
      : await supabase
          .from("blog_votes")
          .delete()
          .eq("blog_id", blogId)
          .eq("user_id", user.id);

    if (error) {
      setVoted(!next);
      setCount((c) => c + (next ? -1 : 1));
    }
    setBusy(false);
  }

  if (size === "lg") {
    return (
      <button
        onClick={toggle}
        disabled={busy}
        aria-pressed={voted}
        className={`flex w-16 flex-col items-center gap-0.5 rounded-xl border py-3 transition-colors ${
          voted
            ? "border-maroon bg-maroon-wash text-maroon"
            : "border-line text-muted hover:border-maroon hover:text-maroon"
        }`}
      >
        <span className="text-lg leading-none">▲</span>
        <span className="font-serif text-lg font-semibold tabular-nums">
          {count}
        </span>
        <span className="text-[0.6rem] uppercase tracking-wide">
          {voted ? "Upvoted" : "Upvote"}
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={voted}
      aria-label={voted ? "Remove upvote" : "Upvote this post"}
      className={`chip transition-colors ${
        voted
          ? "bg-maroon-wash text-maroon"
          : "bg-sunk text-muted hover:bg-maroon-wash hover:text-maroon"
      }`}
    >
      ▲ <span className="tabular-nums">{count}</span>
    </button>
  );
}
