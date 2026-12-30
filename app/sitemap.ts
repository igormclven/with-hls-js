import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site";

const ROUTES = ["/", "/laboratorio", "/recetas", "/guia"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();

  return ROUTES.map((path) => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: path === "/" ? "monthly" : "weekly",
    priority: path === "/" ? 1 : path === "/laboratorio" ? 0.9 : 0.7,
  }));
}
