import { redirect } from "next/navigation";
import { BlogComposer } from "@/components/blog/blog-composer";
import { getProfile } from "@/lib/supabase/server";

export const metadata = { title: "Write a post" };

export default async function NewBlogPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?next=/blogs/new");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <p className="eyebrow">Share it with the community</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
        Write a post
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        A testimony, a reflection, a poem, a song you recorded, a clip from a
        gathering — all of it belongs here.
      </p>

      <div className="mt-8">
        <BlogComposer profile={profile} />
      </div>
    </div>
  );
}
