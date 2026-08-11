import { AlumniManager } from "@/components/admin/alumni-manager";
import { createClient } from "@/lib/supabase/server";
import type { Alumnus } from "@/lib/types";

export const metadata = { title: "Alumni · Admin" };
export const revalidate = 0;

export default async function AdminAlumni() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("alumni")
    .select("*")
    .order("sort_order")
    .order("full_name");

  return <AlumniManager alumni={(data ?? []) as Alumnus[]} />;
}
