import { Hero } from "@/components/hero/Hero";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MusicSection } from "@/components/music/MusicSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { HobbiesSection } from "@/components/sections/HobbiesSection";
import { SideProjectsSection } from "@/components/sections/SideProjectsSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { WorkSection } from "@/components/sections/WorkSection";
import { profile } from "@/lib/data/profile";
import { socialLinks } from "@/lib/data/socials";

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  alternateName: profile.alias,
  jobTitle: profile.title,
  url: profile.seo.url,
  address: { "@type": "PostalAddress", addressLocality: "Mandaluyong", addressCountry: "PH" },
  sameAs: socialLinks.map((link) => link.url),
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />
      <Header />
      <main id="main-content">
        <Hero />
        <WorkSection />
        <SideProjectsSection />
        <SkillsSection />
        <HobbiesSection />
        <MusicSection />
        <AboutSection />
        <TestimonialsSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
