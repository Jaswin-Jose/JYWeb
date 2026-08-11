import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/supabase/server";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/reflections", label: "Reflections" },
  { href: "/admin/notices", label: "Notices" },
  { href: "/admin/books", label: "Books" },
  { href: "/admin/prayers", label: "Daily Prayers" },
  { href: "/admin/prayer-wall", label: "Prayer Wall" },
  { href: "/admin/alumni", label: "Alumni" },
  { href: "/admin/core-team", label: "Core Team" },
  { href: "/admin/members", label: "Members" },
];

export default async function AdminLayout({
  children,
}: LayoutProps<"/admin">) {
  // The middleware already gates /admin; this is defence in depth for the
  // case where the matcher is ever loosened.
  const profile = await getProfile();
  if (profile?.role !== "admin") redirect("/");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="eyebrow">Signed in as {profile.full_name}</p>
        <h1 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight">
          Admin
        </h1>
      </header>

      <nav className="mb-9 flex flex-wrap gap-1.5 border-b border-line pb-4">
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className="rounded-full px-3.5 py-1.5 text-sm text-muted transition-colors hover:bg-maroon-wash hover:text-maroon"
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {children}
    </div>
  );
}
