import type { MetadataRoute } from "next";
import { posts, readPost } from "@/lib/blog";
import { profile } from "@/lib/data/profile";

export default function sitemap(): MetadataRoute.Sitemap {
  // Posts, and the list of them, are offered only once there is text to read.
  const written = posts.filter((post) => readPost(post.slug)).map((post) => `/blog/${post.slug}`);
  const paths = ["", "/chat", "/hire", "/me", ...(written.length ? ["/blog", ...written] : [])];
  return paths.map((path) => ({ url: `${profile.seo.url}${path}` }));
}
