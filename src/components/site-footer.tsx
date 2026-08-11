import Link from "next/link";
import { LogoLockup } from "@/components/logo";

const COLUMNS = [
  {
    title: "Gather",
    links: [
      { href: "/reflections", label: "Gathering Reflections" },
      { href: "/prayers", label: "Daily Prayers" },
      { href: "/prayer-wall", label: "Prayer Wall" },
      { href: "/notices", label: "Notice Board" },
    ],
  },
  {
    title: "Community",
    links: [
      { href: "/blogs", label: "Blogs" },
      { href: "/books", label: "Books" },
      { href: "/core-team", label: "Core Team" },
      { href: "/alumni", label: "Alumni & Ministries" },
      { href: "/chat", label: "Members' Chat" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-sunk">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-4">
            <LogoLockup size={56} />
            <div className="leading-tight">
              <div className="font-serif text-lg font-semibold">Jesus Youth</div>
              <div className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-gold">
                CET Campus
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            A community of students at the College of Engineering Trivandrum,
            walking together in prayer, the Word and friendship.
          </p>
          <p className="mt-4 text-sm italic text-subtle">
            &ldquo;Where two or three gather in my name, there am I with
            them.&rdquo; — Matthew 18:20
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="eyebrow mb-3">{col.title}</h3>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm text-muted transition-colors hover:text-maroon"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line px-4 py-5 text-center text-xs text-subtle sm:px-6">
        © {new Date().getFullYear()} Jesus Youth · CET Campus. Built by the
        campus team.
      </div>
    </footer>
  );
}
