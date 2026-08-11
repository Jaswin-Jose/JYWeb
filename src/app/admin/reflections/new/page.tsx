import { redirect } from "next/navigation";
import { ReflectionEditor } from "@/components/admin/reflection-editor";
import { getProfile } from "@/lib/supabase/server";

export const metadata = { title: "New reflection" };

export default async function NewReflection() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  return (
    <div className="max-w-3xl">
      <h2 className="mb-6 font-serif text-xl font-semibold">
        New gathering reflection
      </h2>
      <ReflectionEditor authorId={profile.id} />
    </div>
  );
}
