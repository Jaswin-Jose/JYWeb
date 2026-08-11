import Link from "next/link";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { AlumniDirectory } from "@/components/alumni-directory";
import { createClient, isAdmin } from "@/lib/supabase/server";
import type { Alumnus } from "@/lib/types";

export const metadata = {
  title: "Alumni & Ministries",
  description:
    "JYCET friends who have gone on to serve in JY MEST and other Jesus Youth ministries.",
};

export const revalidate = 300;

export default async function AlumniPage() {
  const supabase = await createClient();
  const admin = await isAdmin();

  const { data } = await supabase
    .from("alumni")
    .select("*")
    .order("sort_order")
    .order("full_name");

  const alumni = (data ?? []) as Alumnus[];

  return (
    <>
      <PageHeader
        eyebrow="Once JYCET, always JY"
        title="Where our people are now"
        lead="Friends who started on this campus and now serve across the Jesus Youth family — JY MEST and beyond. The campus was the beginning, not the end."
        action={
          admin ? (
            <Link href="/admin/alumni" className="btn btn-primary">
              Manage alumni
            </Link>
          ) : undefined
        }
      />

      <Section>
        {alumni.length === 0 ? (
          <EmptyState
            icon="🌍"
            title="No alumni listed yet"
            body="An admin can add former JYCET members and the ministries they serve in now."
          />
        ) : (
          <AlumniDirectory alumni={alumni} />
        )}
      </Section>
    </>
  );
}
