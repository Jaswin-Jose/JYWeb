/**
 * Site visibility, driven by one environment variable.
 *
 *   NEXT_PUBLIC_SITE_VISIBILITY=unlisted   (default)
 *     Anyone with the link sees everything, but search engines are told not
 *     to index or follow. No sitemap is published.
 *
 *   NEXT_PUBLIC_SITE_VISIBILITY=public
 *     Normal indexing, sitemap published.
 *
 * Going live is a one-word change in the hosting dashboard plus a redeploy —
 * no code edits, and nothing to remember to undo.
 *
 * NOTE: unlisted is *obscurity, not security*. It keeps the site out of
 * Google; it does not stop anyone who has the URL. Everything here was always
 * meant to be world-readable, so that is the right trade. If you need it
 * genuinely sealed, put a password on it at the host instead.
 */
export type Visibility = "unlisted" | "public";

export const visibility: Visibility =
  process.env.NEXT_PUBLIC_SITE_VISIBILITY === "public" ? "public" : "unlisted";

export const isPublic = visibility === "public";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

/** Fed straight into the root layout's metadata. */
export const robotsPolicy = isPublic
  ? { index: true, follow: true }
  : {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false },
    };
