import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { Reflection } from "@/lib/types";

export const revalidate = 0;

export default async function AdminReflections() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reflections")
    .select("*")
    .order("gathering_date", { ascending: false });

  const reflections = (data ?? []) as Reflection[];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold">Reflections</h2>
        <Link href="/admin/reflections/new" className="btn btn-primary">
          ＋ New reflection
        </Link>
      </div>

      {reflections.length === 0 ? (
        <EmptyState
          icon="📖"
          title="No reflections yet"
          action={
            <Link href="/admin/reflections/new" className="btn btn-primary">
              Write the first one
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {reflections.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/reflections/${r.id}`}
                className="card flex items-center gap-4 p-4 transition-shadow hover:shadow-card"
              >
                {r.photo_urls[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.photo_urls[0]}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-gold-wash text-xl text-gold">
                    ✝
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.title}</p>
                  <p className="text-xs text-subtle">
                    {formatDate(r.gathering_date)}
                    {r.scripture_ref && ` · ${r.scripture_ref}`}
                    {r.photo_urls.length > 0 &&
                      ` · ${r.photo_urls.length} photo${r.photo_urls.length === 1 ? "" : "s"}`}
                  </p>
                </div>

                <span className="shrink-0 text-sm text-subtle">Edit →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
