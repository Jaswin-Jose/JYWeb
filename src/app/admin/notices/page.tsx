import { NoticeManager } from "@/components/admin/notice-manager";
import { createClient, getProfile } from "@/lib/supabase/server";
import type { Notice } from "@/lib/types";

export const metadata = { title: "Notices · Admin" };
export const revalidate = 0;

export default async function AdminNotices() {
  const supabase = await createClient();
  const profile = await getProfile();

  const { data } = await supabase
    .from("notices")
    .select("*")
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });

  return (
    <NoticeManager
      notices={(data ?? []) as Notice[]}
      authorId={profile!.id}
    />
  );
}
