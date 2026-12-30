import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormattedMessage } from "@/components/chat/FormattedMessage";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Hold } from "@/components/layout/Hold";
import { Arrow } from "@/components/sections/BlogSection";
import { coverOf, minutes, posts, readPost, splitBlocks, type Block } from "@/lib/blog";
import { jsonLd, pageMeta, postSchema } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((item) => item.slug === slug);
  if (!post) return {};
  const meta = pageMeta({ title: post.title, description: post.description ?? post.title, path: `/blog/${slug}`, image: coverOf(slug), imageAlt: post.cover });
  return {
    ...meta,
    openGraph: { ...meta.openGraph, type: "article", publishedTime: post.date },
    ...(!readPost(slug) && { robots: { index: false } }),
  };
}

const longDate = (date: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
const idOf = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Part({ image, heading, note, stats, text, small, fade }: Block & { fade?: string }) {
  // Drawings go into the page itself, where they take the colors of the theme.
  if (image?.startsWith("/blog/") && image.endsWith(".svg"))
    return <div role="img" aria-label={text} className={`${fade} mx-auto max-w-[26rem] [&>svg]:h-auto [&>svg]:w-full`} dangerouslySetInnerHTML={{ __html: readFileSync(join(process.cwd(), "public", image), "utf8") }} />;
  // Pictures are 1200 x 630 covers, or the desk's own stills at 1600 x 900.
  if (image) return <Image src={image} alt={text} width={image.endsWith(".webp") ? 1600 : 1200} height={image.endsWith(".webp") ? 900 : 630} sizes="(width >= 64rem) 60rem, 100vw" className={`${fade} h-auto w-full rounded-2xl`} />;
  if (stats)
    return (
      <dl className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        {stats.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse justify-end rounded-2xl bg-sky p-5">
            <dt className="text-base text-ink-muted">{label}</dt>
            <dd className="text-2xl font-extrabold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
    );
  if (small) return <p className="text-sm text-ink-muted">{text}</p>;
  if (note) return <aside className="rounded-2xl border border-border p-5 [border-left:4px_solid_var(--color-primary)]"><FormattedMessage content={text} /></aside>;
  if (heading) return <h2 id={idOf(text)} className="block-title scroll-mt-24 pt-5">{text}</h2>;
  return <FormattedMessage content={text} />;
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const at = posts.findIndex((item) => item.slug === slug);
  const post = posts[at];
  if (!post) notFound();
  const next = posts[(at + 1) % posts.length];
  const text = readPost(slug);
  const blocks = splitBlocks(text);
  const headings = blocks.filter((block) => block.heading);

  return (
    <>
      {text && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(postSchema(post))} />}
      <Header />
      {text && <div aria-hidden className="read-progress" />}
      <Hold>
      <main id="main-content" className="wrap pb-24 pt-28 md:pb-36 md:pt-36">
        <article className="read mx-auto max-w-[60rem] break-words">
          <Link href="/blog" className="link inline-flex min-h-11 items-center">← All posts</Link>
          <h1 className="display mt-4">{post.title}</h1>
          {text && (
            <p className="mt-5 text-ink-muted">
              {post.date && <><time dateTime={post.date}>{longDate(post.date)}</time> · </>}{minutes(text)} min read
            </p>
          )}
          <Image src={coverOf(slug)} alt={post.cover} width={1200} height={630} priority fetchPriority="high" sizes="(width >= 64rem) 60rem, 100vw" className="mt-8 h-auto w-full rounded-3xl" />
          {text ? (
            <div className="mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_13rem]">
              {headings.length > 2 && (
                <nav aria-labelledby="contents" className="self-start max-lg:rounded-2xl max-lg:bg-sky max-lg:p-5 lg:sticky lg:top-24 lg:order-1">
                  <p id="contents" className="font-bold">In this post</p>
                  <ul className="mt-1">
                    {headings.map((heading) => (
                      <li key={heading.text}><a href={`#${idOf(heading.text)}`} className="flex min-h-11 items-center py-1.5 leading-snug text-ink-muted hover:text-link">{heading.text}</a></li>
                    ))}
                  </ul>
                </nav>
              )}
              <div className="min-w-0 space-y-5 text-lg">
                {/* A picture right at the start, or after one paragraph, can be on the first screen: it is left alone. */}
                {blocks.map((block, i) => <Part key={i} {...block} fade={i > 1 ? "fade" : ""} />)}
              </div>
            </div>
          ) : (
            <p className="mt-10 rounded-2xl bg-sky p-6 text-xl font-semibold">Coming soon</p>
          )}
        </article>
        <Link href={`/blog/${next.slug}`} className="group mx-auto mt-20 grid max-w-[60rem] items-center gap-6 rounded-3xl bg-sky p-5 sm:grid-cols-[16rem_1fr_auto] sm:pr-8">
          <Image src={coverOf(next.slug)} alt="" width={1200} height={630} sizes="(width >= 40rem) 16rem, 100vw" className="h-auto w-full rounded-2xl" />
          <span>
            <span className="text-ink-muted">Next post</span>
            <span className="mt-1 block text-2xl font-bold leading-tight tracking-tight group-hover:text-link">{next.title}</span>
          </span>
          <Arrow className="hidden text-link transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 sm:block" />
        </Link>
      </main>
      <Footer />
      </Hold>
    </>
  );
}
