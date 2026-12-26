import type { MetadataRoute } from "next";
import { profile } from "@/lib/data/profile";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: profile.seo.url }, { url: `${profile.seo.url}/chat` }];
}
