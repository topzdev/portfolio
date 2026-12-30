import type { Viewport } from "next";
import { Desk } from "@/components/draft/Desk";
import { stillPreload } from "@/components/draft/stills";
import { Calm } from "@/components/fx/Calm";
import { Peek } from "@/components/fx/Peek";
import { TechStrip } from "@/components/fx/TechStrip";
import { MusicSection } from "@/components/music/MusicSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { BlogSection } from "@/components/sections/BlogSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { profile } from "@/lib/data/profile";
import { homeSchema, jsonLd, pageMeta } from "@/lib/seo";

/** The top of the desk's picture (.stage::after in draft.module.css). */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ece8e0" },
    { media: "(prefers-color-scheme: dark)", color: "#140d09" },
  ],
};

export const metadata = pageMeta({ title: { absolute: profile.seo.title }, description: profile.seo.description, path: "/" });

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(homeSchema)} />
      <script dangerouslySetInnerHTML={{ __html: stillPreload }} />
      <Desk />
      <TechStrip />
      <Peek at="projects" />
      <ProjectsSection />
      <Peek at="skills" />
      <SkillsSection />
      <Peek at="music" />
      <MusicSection />
      <AboutSection />
      <Peek at="testimonials" />
      <TestimonialsSection />
      <BlogSection />
      <Peek at="contact" />
      <ContactSection />
      <Calm />
    </>
  );
}
