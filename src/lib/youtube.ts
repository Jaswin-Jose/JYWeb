/**
 * Video posts embed YouTube rather than uploading files.
 *
 * A 50 MB upload would eat 5% of the Supabase free tier's 1 GB storage, and
 * every view streams the whole file against a 5 GB monthly egress budget.
 * YouTube costs nothing, transcodes for slow phones, and an *unlisted* video
 * is exactly as private as this site is: reachable only by link.
 */

/** Accepts watch, youtu.be, shorts, embed and live URLs, or a bare ID. */
export function parseYouTubeId(input: string | null | undefined): string | null {
  if (!input) return null;
  const value = input.trim();
  if (!value) return null;

  // A bare 11-character video ID.
  if (/^[\w-]{11}$/.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value.startsWith("http") ? value : `https://${value}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return /^[\w-]{11}$/.test(id) ? id : null;
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && /^[\w-]{11}$/.test(v)) return v;

    const match = url.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/);
    if (match) return match[2];
  }

  return null;
}

/**
 * youtube-nocookie.com does not set tracking cookies until playback starts,
 * which keeps a ministry site from quietly tracking students who never press
 * play.
 */
export function youTubeEmbedUrl(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

export function youTubeWatchUrl(id: string) {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** Thumbnail for feed cards — no player, no iframe, no tracking. */
export function youTubeThumbnail(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
