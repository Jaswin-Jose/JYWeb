import Link from "next/link";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { CoreTeamBrowser } from "@/components/core-team-browser";
import { createClient, isAdmin } from "@/lib/supabase/server";
import type { CoreTeam, CoreTeamMember } from "@/lib/types";

export const metadata = {
  title: "Core Team",
  description:
    "The team leading Jesus Youth CET this year, and everyone who carried it before.",
};

export const revalidate = 300;

export type TeamWithMembers = CoreTeam & { members: CoreTeamMember[] };

export default async function CoreTeamPage() {
  const supabase = await createClient();
  const admin = await isAdmin();

  const [{ data: teamRows }, { data: memberRows }] = await Promise.all([
    supabase
      .from("core_teams")
      .select("*")
      .order("academic_year", { ascending: false }),
    supabase.from("core_team_members").select("*").order("sort_order"),
  ]);

  const members = (memberRows ?? []) as CoreTeamMember[];
  const teams: TeamWithMembers[] = ((teamRows ?? []) as CoreTeam[]).map((t) => ({
    ...t,
    members: members.filter((m) => m.team_id === t.id),
  }));

  return (
    <>
      <PageHeader
        eyebrow="Servant leadership"
        title="Core Team"
        lead="The friends who carry the unit — this year, and every year before. Scroll back through the generations."
        action={
          admin ? (
            <Link href="/admin/core-team" className="btn btn-primary">
              Manage teams
            </Link>
          ) : undefined
        }
      />

      <Section>
        {teams.length === 0 ? (
          <EmptyState
            icon="👥"
            title="No teams added yet"
            body="An admin can add the current core team and the previous years from the admin area."
          />
        ) : (
          <CoreTeamBrowser teams={teams} />
        )}
      </Section>
    </>
  );
}
