import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import { PostList } from "@/components/sections/BlogSection";
import { posts, readPost } from "@/lib/blog";
import { profile } from "@/lib/data/profile";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({ title: "Blog", description: `Posts by ${profile.name} on building a 3D portfolio, site speed, AI coding tools, a desk setup and going full-time.`, path: "/blog" }),
  // Nothing to find here until at least one post has text.
  ...(!posts.some((post) => readPost(post.slug)) && { robots: { index: false } }),
};

export default function BlogPage() {
  return (
    <>
      <Header />
      <Hold>
      <main id="main-content" className="wrap pb-24 pt-28 md:pb-36 md:pt-36">
        <h1 className="display">Blog</h1>
        <PostList as="h2" />
      </main>
      <Footer />
      </Hold>
    </>
  );
}
