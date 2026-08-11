import type { MetadataRoute } from "next";
import { isPublic, siteUrl } from "@/lib/visibility";

export default function robots(): MetadataRoute.Robots {
  if (!isPublic) {
    // Link-only: ask every crawler to stay away entirely.
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Never worth indexing, in either mode.
        disallow: ["/admin", "/account", "/chat", "/auth/", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
