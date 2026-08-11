import { PrayerModeration } from "@/components/admin/prayer-moderation";
import { createClient } from "@/lib/supabase/server";
import type { PrayerRequest } from "@/lib/types";

export const metadata = { title: "Prayer wall · Admin" };
export const revalidate = 0;

export default async function AdminPrayerWall() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("prayer_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);

  return <PrayerModeration requests={(data ?? []) as PrayerRequest[]} />;
}
