import { CoreTeamManager } from "@/components/admin/core-team-manager";
import { createClient } from "@/lib/supabase/server";
import type { CoreTeam, CoreTeamMember } from "@/lib/types";

export const metadata = { title: "Core team · Admin" };
export const revalidate = 0;

export default async function AdminCoreTeam() {
  const supabase = await createClient();

  const [{ data: teams }, { data: members }] = await Promise.all([
    supabase
      .from("core_teams")
      .select("*")
      .order("academic_year", { ascending: false }),
    supabase.from("core_team_members").select("*").order("sort_order"),
  ]);

  return (
    <CoreTeamManager
      teams={(teams ?? []) as CoreTeam[]}
      members={(members ?? []) as CoreTeamMember[]}
    />
  );
}
