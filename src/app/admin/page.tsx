import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin" };
export const revalidate = 0;

const ACTIONS = [
  {
    href: "/admin/reflections/new",
    title: "Post a gathering reflection",
    body: "Write up the Word from the last gathering and add photos.",
    icon: "📖",
  },
  {
    href: "/admin/notices/new",
    title: "Pin a notice",
    body: "Upload a poster and pin it to the top of the board.",
    icon: "📌",
  },
  {
    href: "/admin/prayers/new",
    title: "Add a daily prayer",
    body: "Malayalam, English, or both side by side.",
    icon: "🙏",
  },
  {
    href: "/admin/alumni",
    title: "Add an alumnus",
    body: "A JYCET friend now serving in another ministry.",
    icon: "🌍",
  },
];

export default async function AdminHome() {
  const supabase = await createClient();

  const counts = await Promise.all(
    (
      [
        ["prayer_requests", "Prayer requests", "/admin/prayer-wall"],
        ["reflections", "Reflections", "/admin/reflections"],
        ["notices", "Notices", "/admin/notices"],
        ["daily_prayers", "Daily prayers", "/admin/prayers"],
        ["blogs", "Blogs", "/blogs"],
        ["profiles", "Members", "/admin/members"],
      ] as const
    ).map(async ([table, label, href]) => {
      const { count } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true });
      return { label, href, count: count ?? 0 };
    }),
  );

  return (
    <div className="grid gap-10">
      <section>
        <h2 className="eyebrow mb-4">At a glance</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {counts.map((c) => (
            <Link key={c.label} href={c.href} className="card p-4 hover:shadow-card">
              <div className="font-serif text-3xl font-semibold text-maroon">
                {c.count}
              </div>
              <div className="mt-1 text-xs text-subtle">{c.label}</div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="eyebrow mb-4">Common jobs</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {ACTIONS.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="card flex gap-4 p-5 transition-shadow hover:shadow-card"
            >
              <span className="text-2xl">{a.icon}</span>
              <span>
                <span className="block font-serif font-semibold">{a.title}</span>
                <span className="mt-1 block text-sm text-muted">{a.body}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
