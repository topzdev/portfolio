import Image from "next/image";
import Link from "next/link";
import { coverOf, minutes, posts, readPost } from "@/lib/blog";
import { FollowPointer } from "@/components/fx/FollowPointer";
import styles from "./BlogSection.module.css";

/** Each post is a row with its cover: always in the row on phones, and sliding in next to the pointer (or for the keyboard) on a computer. */
export function PostList({ as: Title = "h3" }: { as?: "h2" | "h3" }) {
  return (
    <FollowPointer className="mt-10 border-t border-border">
      {posts.map((post, i) => {
        const text = readPost(post.slug);
        return (
          <li key={post.slug} className={styles.row}>
            <Link href={`/blog/${post.slug}`} className={styles.link}>
              <span className={styles.cover}>
                <Image src={coverOf(post.slug)} alt="" fill priority={Title === "h2" && i === 0} sizes="(width >= 64rem) and (hover: hover) and (pointer: fine) 20rem, (width >= 40rem) 12rem, 7rem" className="object-cover" />
              </span>
              <span className={styles.words}>
                <Title className={styles.title}>{post.title}</Title>
                {post.description && <span className={styles.about}>{post.description}</span>}
                <span className={styles.time}>{text ? `${minutes(text)} min read` : "Coming soon"}</span>
              </span>
              <Arrow className={styles.arrow} />
            </Link>
          </li>
        );
      })}
    </FollowPointer>
  );
}

export function Arrow({ className }: { className?: string }) {
  return (
    <span aria-hidden className={className}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
    </span>
  );
}

export function BlogSection() {
  return (
    <section id="blog" className="section">
      <div className="reveal wrap">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 className="section-title">Blog</h2>
          <Link href="/blog" className="link inline-flex min-h-11 items-center">All posts</Link>
        </div>
        <PostList />
      </div>
    </section>
  );
}
