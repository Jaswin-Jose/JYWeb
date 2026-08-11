import Link from "next/link";
import { LogoLockup } from "@/components/logo";
import { Section, SectionHeading } from "@/components/ui";
import { NoticeCard } from "@/components/notice-card";
import { PrayerCard } from "@/components/prayer/prayer-card";
import { createClient } from "@/lib/supabase/server";
import { excerptFrom, formatDate } from "@/lib/utils";
import type {
  Blog,
  CoreTeam,
  CoreTeamMember,
  DailyPrayer,
  Notice,
  PrayerRequest,
  Reflection,
  WithAuthor,
} from "@/lib/types";

export const revalidate = 60;

export default async function HomePage() {
  const supabase = await createClient();

  const [
    { data: reflections },
    { data: notices },
    { data: prayers },
    { data: dailyPrayers },
    { data: blogs },
    { data: teams },
  ] = await Promise.all([
    supabase
      .from("reflections")
      .select("*")
      .order("gathering_date", { ascending: false })
      .limit(3),
    supabase
      .from("notices")
      .select("*")
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(3),
    supabase
      .from("prayer_requests")
      .select("*")
      .neq("status", "hidden")
      .order("created_at", { ascending: false })
      .limit(4),
    supabase.from("daily_prayers").select("*").order("sort_order").limit(1),
    supabase
      .from("blogs")
      .select("*, author:profiles(id, full_name, avatar_url)")
      .eq("status", "published")
      .order("upvote_count", { ascending: false })
      .limit(3),
    supabase.from("core_teams").select("*").eq("is_current", true).limit(1),
  ]);

  const latestReflection = (reflections ?? [])[0] as Reflection | undefined;
  const currentTeam = (teams ?? [])[0] as CoreTeam | undefined;

  let teamMembers: CoreTeamMember[] = [];
  if (currentTeam) {
    const { data } = await supabase
      .from("core_team_members")
      .select("*")
      .eq("team_id", currentTeam.id)
      .order("sort_order")
      .limit(6);
    teamMembers = (data ?? []) as CoreTeamMember[];
  }

  const prayerOfTheDay = (dailyPrayers ?? [])[0] as DailyPrayer | undefined;

  return (
    <>
      <Hero />

      {latestReflection && (
        <Section>
          <SectionHeading
            eyebrow="From our last gathering"
            title="The Word we broke open"
            href="/reflections"
          />
          <Link
            href={`/reflections/${latestReflection.id}`}
            className="card group grid overflow-hidden transition-shadow hover:shadow-card md:grid-cols-2"
          >
            {latestReflection.photo_urls[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={latestReflection.photo_urls[0]}
                alt=""
                className="h-60 w-full object-cover md:h-full"
              />
            ) : (
              <div className="grid h-60 place-items-center bg-gold-wash md:h-full">
                <span className="font-serif text-5xl text-gold opacity-40">✝</span>
              </div>
            )}
            <div className="p-7 sm:p-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-subtle">
                {formatDate(latestReflection.gathering_date)}
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold leading-snug transition-colors group-hover:text-maroon">
                {latestReflection.title}
              </h3>
              {latestReflection.scripture_ref && (
                <p className="mt-2 font-serif italic text-gold">
                  {latestReflection.scripture_ref}
                </p>
              )}
              <p className="mt-4 text-sm leading-relaxed text-muted">
                {excerptFrom(latestReflection.body, 220)}
              </p>
              <p className="mt-5 text-sm font-semibold text-maroon">
                Read the reflection →
              </p>
            </div>
          </Link>
        </Section>
      )}

      {prayerOfTheDay && <PrayerSpotlight prayer={prayerOfTheDay} />}

      {(notices ?? []).length > 0 && (
        <Section>
          <SectionHeading
            eyebrow="On the board"
            title="What's coming up"
            href="/notices"
          />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(notices as Notice[]).map((n) => (
              <NoticeCard key={n.id} notice={n} />
            ))}
          </div>
        </Section>
      )}

      <Section className="!py-16">
        <div className="rounded-3xl bg-maroon-wash px-6 py-12 sm:px-12">
          <SectionHeading
            eyebrow="Bear one another's burdens"
            title="Prayer Wall"
            href="/prayer-wall"
            hrefLabel="See the whole wall"
          />
          {(prayers ?? []).length === 0 ? (
            <p className="text-sm text-muted">
              No intentions yet.{" "}
              <Link href="/prayer-wall" className="font-semibold text-maroon">
                Be the first to share one →
              </Link>
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {(prayers as PrayerRequest[]).map((p) => (
                <li key={p.id}>
                  <PrayerCard request={p} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8">
            <Link href="/prayer-wall" className="btn btn-primary">
              Share an intention
            </Link>
            <span className="ml-3 text-xs text-muted">
              No account needed — post anonymously if you like.
            </span>
          </div>
        </div>
      </Section>

      {(blogs ?? []).length > 0 && (
        <Section>
          <SectionHeading
            eyebrow="In your own words"
            title="Most loved posts"
            href="/blogs"
          />
          <ul className="grid gap-5 sm:grid-cols-3">
            {(blogs as unknown as WithAuthor<Blog>[]).map((b) => (
              <li key={b.id}>
                <Link
                  href={`/blogs/${b.slug}`}
                  className="card group flex h-full flex-col p-5 transition-shadow hover:shadow-card"
                >
                  <span className="chip self-start bg-gold-wash text-gold">
                    {b.media_type}
                  </span>
                  <h3 className="mt-3 font-serif text-lg font-semibold leading-snug transition-colors group-hover:text-maroon">
                    {b.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                    {b.excerpt || excerptFrom(b.body, 110)}
                  </p>
                  <p className="mt-4 text-xs text-subtle">
                    {b.author?.full_name} · ▲ {b.upvote_count} · 💬{" "}
                    {b.comment_count}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {currentTeam && teamMembers.length > 0 && (
        <Section>
          <SectionHeading
            eyebrow={`Core team ${currentTeam.academic_year}`}
            title="The friends carrying this year"
            href="/core-team"
          />
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            {teamMembers.map((m) => (
              <li key={m.id} className="text-center">
                {m.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.photo_url}
                    alt=""
                    className="aspect-square w-full rounded-2xl object-cover"
                  />
                ) : (
                  <div className="grid aspect-square place-items-center rounded-2xl bg-maroon-wash font-serif text-2xl font-semibold text-maroon">
                    {m.full_name.slice(0, 1)}
                  </div>
                )}
                <p className="mt-2 truncate text-sm font-semibold">
                  {m.full_name}
                </p>
                <p className="truncate text-[0.7rem] uppercase tracking-wide text-gold">
                  {m.position}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <AlumniTeaser />
    </>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-sunk">
      {/* soft radial warmth behind the mark */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 h-96 opacity-60"
        style={{
          background:
            "radial-gradient(50% 60% at 50% 50%, var(--gold-wash), transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <LogoLockup size={104} className="mx-auto" />

        <p className="eyebrow mt-7">College of Engineering Trivandrum</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
          Jesus Youth
          <span className="block text-maroon">CET Campus</span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          A community of students walking together in prayer, the Word and
          friendship — one gathering, one reflection, one shared intention at a
          time.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/prayer-wall" className="btn btn-primary">
            Share a prayer intention
          </Link>
          <Link href="/reflections" className="btn btn-ghost">
            Read the latest reflection
          </Link>
        </div>

        <blockquote className="mx-auto mt-14 max-w-lg border-t border-line pt-8 font-serif text-lg italic leading-relaxed text-muted">
          &ldquo;They devoted themselves to the apostles&rsquo; teaching and to
          fellowship, to the breaking of bread and to prayer.&rdquo;
          <cite className="mt-3 block text-sm not-italic text-gold">
            Acts 2:42
          </cite>
        </blockquote>
      </div>
    </section>
  );
}

function PrayerSpotlight({ prayer }: { prayer: DailyPrayer }) {
  return (
    <Section>
      <SectionHeading
        eyebrow="പ്രാർത്ഥന · Pray with us"
        title={prayer.title_en ?? prayer.title_ml ?? "Today's prayer"}
        href="/prayers"
        hrefLabel="All prayers"
      />
      <div className="card grid gap-8 p-8 md:grid-cols-2">
        {prayer.body_ml && (
          <div>
            <p className="eyebrow mb-3">മലയാളം</p>
            <p className="malayalam whitespace-pre-line text-[1.02rem]">
              {prayer.body_ml}
            </p>
          </div>
        )}
        {prayer.body_en && (
          <div className={prayer.body_ml ? "md:border-l md:border-line md:pl-8" : ""}>
            <p className="eyebrow mb-3">English</p>
            <p className="whitespace-pre-line leading-[1.8]">{prayer.body_en}</p>
          </div>
        )}
      </div>
    </Section>
  );
}

function AlumniTeaser() {
  return (
    <Section>
      <div className="card grid items-center gap-8 p-8 sm:p-12 md:grid-cols-[1fr_auto]">
        <div>
          <p className="eyebrow">Once JYCET, always JY</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
            Our friends are everywhere now
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            The people who sat in these same rooms are serving today across the
            Jesus Youth family — JY MEST and far beyond. The campus was the
            beginning, not the end.
          </p>
        </div>
        <Link href="/alumni" className="btn btn-primary shrink-0">
          Meet the alumni →
        </Link>
      </div>
    </Section>
  );
}
