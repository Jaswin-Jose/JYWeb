"use client";

import { useState } from "react";
import { youTubeEmbedUrl, youTubeThumbnail } from "@/lib/youtube";

/**
 * Facade player: shows the thumbnail until the reader presses play, then
 * swaps in the iframe. Loading YouTube's player on every page view costs
 * ~1 MB and starts tracking before anyone has chosen to watch.
 */
export function YouTubeEmbed({
  videoId,
  title,
}: {
  videoId: string;
  title?: string;
}) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="relative aspect-video w-full bg-black">
        <iframe
          src={`${youTubeEmbedUrl(videoId)}&autoplay=1`}
          title={title ?? "Video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    );
  }

  return (
    <button
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden bg-black"
      aria-label={`Play video${title ? `: ${title}` : ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={youTubeThumbnail(videoId)}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
      />
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-black/70 backdrop-blur transition-transform group-hover:scale-110">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
