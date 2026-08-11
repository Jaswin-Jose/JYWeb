import { MemberManager } from "@/components/admin/member-manager";
import { createClient, getProfile } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Members · Admin" };
export const revalidate = 0;

export default async function AdminMembers() {
  const supabase = await createClient();
  const me = await getProfile();

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <MemberManager members={(data ?? []) as Profile[]} currentUserId={me!.id} />
  );
}
