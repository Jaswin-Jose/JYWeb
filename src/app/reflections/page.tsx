import Link from "next/link";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { createClient, isAdmin } from "@/lib/supabase/server";
import { formatDate, excerptFrom } from "@/lib/utils";
import type { Reflection } from "@/lib/types";

export const metadata = {
  title: "Gathering Reflections",
  description:
    "The Word we broke open at each Jesus Youth CET gathering, with photos from the evening.",
};

export const revalidate = 60;

export default async function ReflectionsPage() {
  const supabase = await createClient();
  const admin = await isAdmin();

  const { data } = await supabase
    .from("reflections")
    .select("*")
    .order("gathering_date", { ascending: false });

  const reflections = (data ?? []) as Reflection[];
  const [latest, ...rest] = reflections;

  return (
    <>
      <PageHeader
        eyebrow="After every gathering"
        title="Reflections"
        lead="What we read, what we heard, and what we carried home — written up after each gathering so nobody misses out."
        action={
          admin ? (
            <Link href="/admin/reflections/new" className="btn btn-primary">
              ＋ New reflection
            </Link>
          ) : undefined
        }
      />

      <Section>
        {reflections.length === 0 ? (
          <EmptyState
            icon="📖"
            title="No reflections yet"
            body="After the next gathering, the team will post the Word and photos here."
          />
        ) : (
          <>
            <FeaturedReflection reflection={latest} />

            {rest.length > 0 && (
              <div className="mt-12">
                <h2 className="eyebrow mb-5">Earlier gatherings</h2>
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((r) => (
                    <li key={r.id}>
                      <ReflectionCard reflection={r} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </Section>
    </>
  );
}

function FeaturedReflection({ reflection }: { reflection: Reflection }) {
  const cover = reflection.photo_urls[0];
  return (
    <Link
      href={`/reflections/${reflection.id}`}
      className="card group grid overflow-hidden transition-shadow hover:shadow-card md:grid-cols-2"
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt=""
          className="h-64 w-full object-cover md:h-full"
        />
      ) : (
        <div className="grid h-64 place-items-center bg-gold-wash md:h-full">
          <span className="font-serif text-5xl text-gold opacity-40">✝</span>
        </div>
      )}

      <div className="p-7 sm:p-9">
        <span className="chip bg-maroon-wash text-maroon">Most recent</span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-subtle">
          {formatDate(reflection.gathering_date)}
        </p>
        <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug transition-colors group-hover:text-maroon sm:text-3xl">
          {reflection.title}
        </h2>
        {reflection.scripture_ref && (
          <p className="mt-2 font-serif italic text-gold">
            {reflection.scripture_ref}
          </p>
        )}
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {excerptFrom(reflection.body, 240)}
        </p>
        <p className="mt-5 text-sm font-semibold text-maroon">
          Read the reflection →
        </p>
      </div>
    </Link>
  );
}

function ReflectionCard({ reflection }: { reflection: Reflection }) {
  const cover = reflection.photo_urls[0];
  return (
    <Link
      href={`/reflections/${reflection.id}`}
      className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card"
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="h-40 w-full object-cover" />
      ) : (
        <div className="grid h-40 place-items-center bg-gold-wash">
          <span className="font-serif text-3xl text-gold opacity-40">✝</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-subtle">
          {formatDate(reflection.gathering_date, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug transition-colors group-hover:text-maroon">
          {reflection.title}
        </h3>
        {reflection.scripture_ref && (
          <p className="mt-1 text-sm italic text-gold">
            {reflection.scripture_ref}
          </p>
        )}
        <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">
          {excerptFrom(reflection.body, 120)}
        </p>
        {reflection.photo_urls.length > 1 && (
          <p className="mt-3 text-xs text-subtle">
            📷 {reflection.photo_urls.length} photos
          </p>
        )}
      </div>
    </Link>
  );
}
