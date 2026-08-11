"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

const NAV = [
  { href: "/reflections", label: "Reflections" },
  { href: "/prayers", label: "Prayers" },
  { href: "/prayer-wall", label: "Prayer Wall" },
  { href: "/notices", label: "Notices" },
  { href: "/blogs", label: "Blogs" },
  { href: "/books", label: "Books" },
  { href: "/core-team", label: "Core Team" },
  { href: "/alumni", label: "Alumni" },
];

export function SiteHeader({
  profile,
}: {
  profile: (Profile & { email: string | null }) | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function signOut() {
    setOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    // The header is rendered from a server-side profile, so the tree has to
    // be refetched for the signed-out state to appear.
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0">
          <Wordmark />
        </Link>

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "bg-maroon-wash font-semibold text-maroon"
                    : "text-muted hover:bg-sunk hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <ThemeToggle />

          {profile ? (
            <div className="hidden items-center gap-2 sm:flex">
              {profile.role === "admin" && (
                <Link href="/admin" className="btn btn-ghost !py-1.5 !text-xs">
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-full border border-line bg-elevated py-1 pl-1 pr-3"
                title={profile.email ?? undefined}
              >
                <Avatar profile={profile} />
                <span className="max-w-24 truncate text-xs font-medium">
                  {profile.full_name}
                </span>
              </Link>
              <button
                onClick={signOut}
                className="text-xs text-subtle hover:text-maroon"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link href="/login" className="btn btn-primary !py-1.5 !text-xs">
              Sign in
            </Link>
          )}

          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-line p-2 lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-line bg-elevated px-4 py-3 lg:hidden">
          <div className="grid gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-sunk hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-line pt-3">
              {profile ? (
                <>
                  <Link
                    href="/account"
                    onClick={() => setOpen(false)}
                    className="btn btn-ghost flex-1"
                  >
                    Account
                  </Link>
                  {profile.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="btn btn-ghost flex-1"
                    >
                      Admin
                    </Link>
                  )}
                  <button onClick={signOut} className="btn btn-ghost flex-1">
                    Sign out
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="btn btn-primary flex-1"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Avatar({
  profile,
  size = 26,
}: {
  profile: Pick<Profile, "full_name" | "avatar_url">;
  size?: number;
}) {
  const initials = profile.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  if (profile.avatar_url) {
    // Avatars come from arbitrary Supabase/Google URLs, so a plain <img>
    // avoids configuring a remote pattern for every possible host.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={profile.avatar_url}
        alt=""
        width={size}
        height={size}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-maroon-wash font-semibold text-maroon"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials || "?"}
    </span>
  );
}
