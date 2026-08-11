import { PageHeader, EmptyState, Section } from "@/components/ui";
import { PrayerForm } from "@/components/prayer/prayer-form";
import { PrayerCard } from "@/components/prayer/prayer-card";
import { createClient } from "@/lib/supabase/server";
import type { PrayerRequest } from "@/lib/types";

export const metadata = {
  title: "Prayer Wall",
  description:
    "Share an intention with the Jesus Youth CET community, and pray for the intentions others have shared.",
};

export const revalidate = 0;

export default async function PrayerWallPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("prayer_requests")
    .select("*")
    .neq("status", "hidden")
    .order("created_at", { ascending: false })
    .limit(120);

  const requests = (data ?? []) as PrayerRequest[];
  const answered = requests.filter((r) => r.status === "answered");

  return (
    <>
      <PageHeader
        eyebrow="Bear one another's burdens"
        title="Prayer Wall"
        lead="Every intention here is carried by the whole community. Anyone may add one — no account needed — and you can add it anonymously."
      />

      <Section className="grid gap-10 lg:grid-cols-[380px_1fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <PrayerForm />

          <div className="card mt-4 p-5">
            <p className="eyebrow mb-2">This wall so far</p>
            <div className="flex gap-6">
              <Stat label="Intentions" value={requests.length} />
              <Stat
                label="Prayers offered"
                value={requests.reduce((n, r) => n + r.pray_count, 0)}
              />
              <Stat label="Answered" value={answered.length} />
            </div>
          </div>
        </div>

        <div>
          {requests.length === 0 ? (
            <EmptyState
              icon="🕯"
              title="The wall is quiet"
              body="Be the first to share an intention. Someone will pray for it."
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {requests.map((r) => (
                <li key={r.id}>
                  <PrayerCard request={r} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="font-serif text-2xl font-semibold text-maroon">{value}</div>
      <div className="text-xs text-subtle">{label}</div>
    </div>
  );
}
