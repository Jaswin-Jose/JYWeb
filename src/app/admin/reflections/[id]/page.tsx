import { notFound, redirect } from "next/navigation";
import { ReflectionEditor } from "@/components/admin/reflection-editor";
import { createClient, getProfile } from "@/lib/supabase/server";
import type { Reflection } from "@/lib/types";

export const metadata = { title: "Edit reflection" };
export const revalidate = 0;

export default async function EditReflection({
  params,
}: PageProps<"/admin/reflections/[id]">) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data } = await supabase
    .from("reflections")
    .select("*")
    .eq("id", id)
    .single();

  if (!data) notFound();

  return (
    <div className="max-w-3xl">
      <h2 className="mb-6 font-serif text-xl font-semibold">Edit reflection</h2>
      <ReflectionEditor
        existing={data as Reflection}
        authorId={data.author_id ?? profile.id}
      />
    </div>
  );
}
