import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/seo/public-routes";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries();
}
