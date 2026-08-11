import { PageHeader, Section, EmptyState } from "@/components/ui";
import { PrayerBook } from "@/components/prayer/prayer-book";
import { createClient } from "@/lib/supabase/server";
import type { DailyPrayer } from "@/lib/types";

export const metadata = {
  title: "Daily Prayers",
  description:
    "Everyday prayers in Malayalam and English — the ones we pray together as a campus unit.",
};

export const revalidate = 300;

export default async function PrayersPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("daily_prayers")
    .select("*")
    .order("sort_order")
    .order("created_at");

  const prayers = (data ?? []) as DailyPrayer[];

  return (
    <>
      <PageHeader
        eyebrow="പ്രാർത്ഥനകൾ · Prayers"
        title="Daily Prayers"
        lead="The prayers we return to every day, in Malayalam and English. Where only one language is available, that is what you'll see."
      />

      <Section>
        {prayers.length === 0 ? (
          <EmptyState
            icon="🙏"
            title="No prayers added yet"
            body="An admin can add prayers from the admin area — Malayalam, English, or both."
          />
        ) : (
          <PrayerBook prayers={prayers} />
        )}
      </Section>
    </>
  );
}
