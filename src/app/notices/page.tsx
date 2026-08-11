import Link from "next/link";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { NoticeCard } from "@/components/notice-card";
import { createClient, isAdmin } from "@/lib/supabase/server";
import type { Notice } from "@/lib/types";

export const metadata = {
  title: "Notice Board",
  description:
    "Posters and announcements from Jesus Youth CET — retreats, gatherings, outreach and more.",
};

export const revalidate = 30;

export default async function NoticesPage() {
  const supabase = await createClient();
  const admin = await isAdmin();

  const { data } = await supabase
    .from("notices")
    .select("*")
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });

  const notices = (data ?? []) as Notice[];
  const pinned = notices.filter((n) => n.is_pinned);
  const rest = notices.filter((n) => !n.is_pinned);

  return (
    <>
      <PageHeader
        eyebrow="What's happening"
        title="Notice Board"
        lead="Retreats, gatherings, outreach and the odd urgent shout. Pinned notices stay at the top."
        action={
          admin ? (
            <Link href="/admin/notices/new" className="btn btn-primary">
              ＋ New notice
            </Link>
          ) : undefined
        }
      />

      <Section>
        {notices.length === 0 ? (
          <EmptyState
            icon="📌"
            title="Nothing on the board"
            body="When something's coming up, the team will pin the poster here."
          />
        ) : (
          <>
            {pinned.length > 0 && (
              <div className="mb-12">
                <h2 className="eyebrow mb-5">📌 Pinned</h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {pinned.map((n) => (
                    <NoticeCard key={n.id} notice={n} />
                  ))}
                </div>
              </div>
            )}

            {rest.length > 0 && (
              <div>
                {pinned.length > 0 && (
                  <h2 className="eyebrow mb-5">Everything else</h2>
                )}
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((n) => (
                    <NoticeCard key={n.id} notice={n} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </Section>
    </>
  );
}
