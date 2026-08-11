import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/ui";
import { PhotoGallery } from "@/components/photo-gallery";
import { createClient, isAdmin } from "@/lib/supabase/server";
import { excerptFrom, formatDate } from "@/lib/utils";
import type { Reflection } from "@/lib/types";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: PageProps<"/reflections/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("reflections")
    .select("title, body")
    .eq("id", id)
    .single();

  if (!data) return { title: "Reflection" };
  return {
    title: data.title,
    description: excerptFrom(data.body, 155),
  };
}

export default async function ReflectionPage({
  params,
}: PageProps<"/reflections/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const admin = await isAdmin();

  const { data } = await supabase
    .from("reflections")
    .select("*")
    .eq("id", id)
    .single();

  if (!data) notFound();
  const reflection = data as Reflection;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/reflections"
        className="text-sm font-semibold text-muted hover:text-maroon"
      >
        ← All reflections
      </Link>

      <header className="mt-6">
        <p className="eyebrow">{formatDate(reflection.gathering_date)}</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          {reflection.title}
        </h1>
        {reflection.led_by && (
          <p className="mt-3 text-sm text-muted">Led by {reflection.led_by}</p>
        )}
        {admin && (
          <Link
            href={`/admin/reflections/${reflection.id}`}
            className="mt-4 inline-block text-sm font-semibold text-gold hover:underline"
          >
            Edit this reflection
          </Link>
        )}
      </header>

      {(reflection.scripture_ref || reflection.scripture_text) && (
        <blockquote className="my-8 rounded-2xl border-l-4 border-gold bg-gold-wash px-6 py-5">
          {reflection.scripture_text && (
            <p className="font-serif text-lg leading-relaxed italic text-ink">
              &ldquo;{reflection.scripture_text}&rdquo;
            </p>
          )}
          {reflection.scripture_ref && (
            <cite className="mt-3 block text-sm font-semibold not-italic text-gold">
              — {reflection.scripture_ref}
            </cite>
          )}
        </blockquote>
      )}

      <RichText text={reflection.body} className="text-[1.02rem]" />

      {reflection.photo_urls.length > 0 && (
        <section className="mt-12">
          <h2 className="eyebrow mb-4">From the gathering</h2>
          <PhotoGallery photos={reflection.photo_urls} />
        </section>
      )}
    </article>
  );
}
