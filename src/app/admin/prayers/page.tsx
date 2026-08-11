import { DailyPrayerManager } from "@/components/admin/daily-prayer-manager";
import { createClient } from "@/lib/supabase/server";
import type { DailyPrayer } from "@/lib/types";

export const metadata = { title: "Daily prayers · Admin" };
export const revalidate = 0;

export default async function AdminPrayers() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("daily_prayers")
    .select("*")
    .order("sort_order")
    .order("created_at");

  return <DailyPrayerManager prayers={(data ?? []) as DailyPrayer[]} />;
}
