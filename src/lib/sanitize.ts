import DOMPurify from "isomorphic-dompurify";

/**
 * Anything stored as HTML gets scrubbed on the way OUT, not just on the way in.
 *
 * Blog bodies are written by members, and the editor runs in their browser
 * where its restrictions are trivially bypassed — a crafted POST straight to
 * PostgREST can put whatever it likes in the column. So the render path is the
 * only place a guarantee can actually be made.
 */
const ALLOWED_TAGS = [
  "p", "br", "strong", "em", "s", "u",
  "h2", "h3", "h4",
  "ul", "ol", "li",
  "blockquote", "code", "pre",
  "a", "span",
];

export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty) return "";

  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "target", "rel", "class"],
    // Block javascript:, data: and friends in hrefs.
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#|\/)/i,
    // Strip the entire element for these, not just the tag.
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "input"],
    FORBID_ATTR: ["style", "onerror", "onload", "onclick"],
  });
}

/**
 * Bodies written before the rich editor existed are plain text with blank
 * lines between paragraphs. Detecting that lets both render correctly without
 * a migration.
 */
export function isHtml(text: string | null | undefined): boolean {
  if (!text) return false;
  return /<(p|h[2-4]|ul|ol|blockquote|strong|em|br)\b[^>]*>/i.test(text);
}

/** Strip tags for excerpts, meta descriptions and card previews. */
export function toPlainText(text: string | null | undefined): string {
  if (!text) return "";
  const withoutTags = isHtml(text)
    ? text
        .replace(/<\/(p|h[2-4]|li|blockquote)>/gi, " ")
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]+>/g, "")
    : text;

  return withoutTags
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
