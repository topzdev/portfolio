import type { Metadata } from "next";
import { coverOf, type Post } from "@/lib/blog";
import { awards, education, jobs } from "@/lib/data/career";
import { profile } from "@/lib/data/profile";
import { skillGroups } from "@/lib/data/skills";
import { socialLinks } from "@/lib/data/socials";

const { url } = profile.seo;
const personId = `${url}/#person`;

/** Next merges openGraph and twitter shallowly, so every page needs the complete objects. */
export function pageMeta({ title, description, path, image = profile.seo.ogImage, imageAlt }: { title: string | { absolute: string }; description: string; path: string; image?: string; imageAlt?: string }): Metadata {
  const plain = typeof title === "string" ? title : title.absolute;
  const images = [{ url: image, width: 1200, height: 630, alt: imageAlt ?? `${profile.name}, ${profile.title.toLowerCase()}, next to a 3D model of the desk` }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: plain, description, url: path, siteName: "topz.dev", locale: "en_US", type: "website", images },
    twitter: { card: "summary_large_image", title: plain, description, creator: `@${profile.seo.twitterHandle}`, images },
  };
}

/** Escapes "<" so no text can close the script tag early. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

export const postSchema = ({ slug, title, description, date }: Post) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: title,
  description,
  datePublished: date,
  url: `${url}/blog/${slug}`,
  image: `${url}${coverOf(slug)}`,
  author: { "@type": "Person", "@id": personId, name: profile.name, url },
});

export const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${url}/#website`,
      name: "topz.dev",
      alternateName: [profile.alias, profile.name],
      url,
      inLanguage: "en",
      publisher: { "@id": personId },
    },
    {
      "@type": "ProfilePage",
      "@id": `${url}/#profile`,
      url,
      name: profile.seo.title,
      isPartOf: { "@id": `${url}/#website` },
      mainEntity: {
        "@type": "Person",
        "@id": personId,
        name: profile.name,
        alternateName: profile.alias,
        jobTitle: profile.title,
        description: profile.intro,
        url,
        image: `${url}/desk/portrait.webp`,
        address: { "@type": "PostalAddress", addressLocality: "Mandaluyong", addressCountry: "PH" },
        sameAs: socialLinks.map((link) => link.url),
        // The first entries are the university and the current job.
        alumniOf: { "@type": "CollegeOrUniversity", name: education[0].place },
        worksFor: { "@type": "Organization", name: jobs[0].company },
        knowsAbout: skillGroups.flatMap((group) => group.skills.map((skill) => skill.name)),
        award: awards.map((award) => award.title),
      },
    },
  ],
};
