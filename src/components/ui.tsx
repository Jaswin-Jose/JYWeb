import Link from "next/link";
import type { ReactNode } from "react";
import { isHtml, sanitizeHtml } from "@/lib/sanitize";

export function PageHeader({
  eyebrow,
  title,
  lead,
  action,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-b border-line bg-sunk">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
            <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
              {title}
            </h1>
            {lead && (
              <p className="mt-4 text-base leading-relaxed text-muted">{lead}</p>
            )}
          </div>
          {action}
        </div>
      </div>
    </div>
  );
}

export function Section({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-auto max-w-6xl px-4 py-12 sm:px-6 ${className}`}>
      {children}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  href,
  hrefLabel = "View all",
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="shrink-0 text-sm font-semibold text-maroon hover:underline"
        >
          {hrefLabel} →
        </Link>
      )}
    </div>
  );
}

export function EmptyState({
  icon = "✦",
  title,
  body,
  action,
}: {
  icon?: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card grid place-items-center px-6 py-16 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-gold-wash text-xl text-gold">
        {icon}
      </div>
      <h3 className="font-serif text-lg font-semibold">{title}</h3>
      {body && <p className="mt-1.5 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/**
 * Renders a body written either in the rich editor (HTML) or before it
 * existed (plain text with blank lines between paragraphs). HTML is always
 * sanitised first — see lib/sanitize.ts for why that happens here.
 */
export function RichText({
  text,
  className = "",
}: {
  text: string | null;
  className?: string;
}) {
  if (!text) return null;

  if (isHtml(text)) {
    return (
      <div
        className={`prose-jy prose-rendered ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
      />
    );
  }

  return (
    <div className={`prose-jy ${className}`}>
      {text
        .split(/\n{2,}/)
        .filter((p) => p.trim())
        .map((para, i) => (
          <p key={i} className="whitespace-pre-line">
            {para.trim()}
          </p>
        ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-maroon/30 bg-maroon-wash px-3 py-2 text-sm text-maroon"
    >
      {children}
    </p>
  );
}

export function SuccessNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="rounded-lg border border-leaf/30 bg-leaf-wash px-3 py-2 text-sm text-leaf"
    >
      {children}
    </p>
  );
}
