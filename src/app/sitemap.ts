import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { isPublic, siteUrl } from "@/lib/visibility";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // While unlisted there is nothing to advertise.
  if (!isPublic) return [];

  const staticPages = [
    "",
    "/reflections",
    "/prayers",
    "/prayer-wall",
    "/notices",
    "/blogs",
    "/core-team",
    "/alumni",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  try {
    const supabase = await createClient();
    const [{ data: reflections }, { data: blogs }] = await Promise.all([
      supabase.from("reflections").select("id, updated_at"),
      supabase.from("blogs").select("slug, updated_at").eq("status", "published"),
    ]);

    return [
      ...staticPages,
      ...(reflections ?? []).map((r) => ({
        url: `${siteUrl}/reflections/${r.id}`,
        lastModified: new Date(r.updated_at),
        priority: 0.7,
      })),
      ...(blogs ?? []).map((b) => ({
        url: `${siteUrl}/blogs/${b.slug}`,
        lastModified: new Date(b.updated_at),
        priority: 0.6,
      })),
    ];
  } catch {
    // A sitemap is not worth failing a build over.
    return staticPages;
  }
}
