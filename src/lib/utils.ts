import { toPlainText } from "@/lib/sanitize";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/**
 * `?next=` is attacker-controllable and ends up in redirect() / router.push(),
 * both of which will happily leave the site. Only same-site absolute paths get
 * through: rejects `https://evil.example`, protocol-relative `//evil.example`,
 * and backslash variants.
 */
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

export function formatDate(
  value: string | Date,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
) {
  return new Intl.DateTimeFormat("en-IN", opts).format(new Date(value));
}

export function formatTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function timeAgo(value: string | Date) {
  const then = new Date(value).getTime();
  const seconds = Math.round((Date.now() - then) / 1000);

  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.35, "week"],
    [12, "month"],
  ];

  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  let amount = seconds;
  for (const [size, unit] of steps) {
    if (Math.abs(amount) < size) return rtf.format(-Math.round(amount), unit);
    amount /= size;
  }
  return rtf.format(-Math.round(amount), "year");
}

export function slugify(text: string) {
  const base = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  // Titles in Malayalam strip down to nothing above, and every slug must be
  // unique anyway, so always append a short random suffix.
  const suffix = Math.random().toString(36).slice(2, 8);
  return base ? `${base}-${suffix}` : `post-${suffix}`;
}

/**
 * Bodies may be rich-editor HTML or legacy plain text. Both of these strip
 * markup first, so every card, meta description and reading estimate stays
 * tag-free no matter which era the content came from.
 */
export function readingTime(body: string | null) {
  const flat = toPlainText(body);
  if (!flat) return 1;
  return Math.max(1, Math.round(flat.split(/\s+/).length / 200));
}

export function excerptFrom(body: string | null, length = 180) {
  const flat = toPlainText(body);
  if (!flat) return "";
  return flat.length <= length ? flat : `${flat.slice(0, length).trimEnd()}…`;
}
