import Link from "next/link";
import { CountUp } from "@/components/fx/CountUp";
import { SplitName } from "@/components/fx/SplitName";
import { TechStrip } from "@/components/fx/TechStrip";
import { Header } from "@/components/layout/Header";
import { ContactSection } from "@/components/sections/ContactSection";
import { awards, education, jobs } from "@/lib/data/career";
import { profile } from "@/lib/data/profile";
import { WORK_NOTE, workProjects } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";
import { socialLinks } from "@/lib/data/socials";
import { pageMeta } from "@/lib/seo";

const title = `Hire ${profile.name}`;
const description = `${profile.title} in ${profile.location}, open to full-time remote or hybrid roles. Projects, skills and work history on one page.`;

export const metadata = pageMeta({ title, description, path: "/hire" });

/** Facts only from the résumé and lib/data. */
const HIGHLIGHTS: React.ReactNode[] = [
  <>Building since 2018, with over <CountUp to={8} /> years of experience.</>,
  "Web and mobile apps with React, Next.js, Vue, Nuxt, Laravel and Node.js.",
  "AI work: an assistant for healthcare workers, and LLM features inside products.",
  "Led redesigns of client websites.",
  "Technology & Automation Excellence Award (2026) and Tech-Driven Innovation Award (2024) at WebDev200.",
];

const github = socialLinks.find((link) => link.label === "GitHub")!.url;

function Block({ id, heading, children }: { id: string; heading: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid gap-4 border-t border-border py-10 md:grid-cols-[14rem_1fr] md:gap-8 md:py-14 print:block print:py-3">
      <h2 className="reveal block-title print:mb-2 print:break-after-avoid print:text-lg">{heading}</h2>
      {children}
    </section>
  );
}

export default function HirePage() {
  return (
    <>
      <Header links={[]} />
      <main id="main-content" className="[body:has([data-dock])_&]:pb-40">
        <div className="wrap pt-24 print:max-w-none print:px-0 print:pt-0">
          <div className="pb-10 pt-4 md:pb-16 md:pt-10 print:py-0 print:pb-3">
            <SplitName text={profile.name} className="display print:text-3xl print:tracking-normal" />
            <p className="mt-2 text-lg text-ink-muted">
              {profile.title} · {profile.location}
            </p>
            <p className="mt-4 text-xl font-bold print:mt-2 print:text-base">Open to full-time remote or hybrid roles</p>
            <div className="mt-5 flex flex-wrap gap-2 print:hidden">
              <a href={profile.resumeUrl} target="_blank" rel="noopener" className="btn btn-primary">Résumé</a>
              <Link href="/blog/one-minute-portfolio-video" className="btn btn-quiet">Watch the 1-minute tour</Link>
              <a href={`mailto:${profile.email}`} className="btn btn-quiet">Email</a>
              <a href={github} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">GitHub</a>
            </div>
            <p className="mt-2 hidden print:block">
              {profile.email} · {profile.phone} · {github.replace("https://", "")} · {profile.seo.url.replace("https://", "")}
            </p>
          </div>

          <Block id="highlights" heading="Highlights">
            <ul data-each className="list-disc space-y-1 pl-5">
              {HIGHLIGHTS.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </Block>
        </div>
        <TechStrip />
        <div className="wrap print:max-w-none print:px-0">
          <Block id="work" heading="Projects">
            <div className="space-y-4 print:space-y-2">
              <p className="reveal text-sm text-ink-muted">{WORK_NOTE}</p>
              <ul data-each className="grid gap-6 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
                {workProjects.map((project) => (
                  <li key={project.id} className="break-inside-avoid">
                    <h3 className="text-xl print:text-base">
                      {project.title}
                    </h3>
                    <p className="mt-1 font-semibold">{project.role}</p>
                    <p>{project.description}</p>
                    <p className="mt-1 text-sm text-ink-muted">{project.stack.join(", ")}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Block>

          <Block id="skills" heading="Skills">
            <dl data-each className="space-y-2">
              {skillGroups.map((group) => (
                <div key={group.label} className="break-inside-avoid">
                  <dt className="font-semibold">{group.label}</dt>
                  <dd className="text-ink-muted">{group.skills.map((skill) => skill.name).join(", ")}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block id="experience" heading="Work history">
            <div data-each className="space-y-6 print:space-y-3">
              {jobs.map((job) => (
                <div key={job.company} className="break-inside-avoid">
                  <h3 className="text-xl print:text-base">{job.title}, {job.company}</h3>
                  <p className="mt-1 text-ink-muted">{job.period}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {job.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </Block>

          <Block id="education" heading="Education">
            <ul data-each className="space-y-3">
              {education.map((item) => (
                <li key={item.title} className="break-inside-avoid">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-ink-muted">{item.place}, {item.period}</p>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="awards" heading="Awards">
            <ul data-each className="space-y-1">
              {awards.map((award) => (
                <li key={award.title} className="break-inside-avoid">
                  <span className="font-semibold">{award.title}</span>, {award.from}, {award.year}
                </li>
              ))}
            </ul>
          </Block>
        </div>
        <div className="border-t border-border print:hidden">
          <ContactSection title="Get in touch" subtitle="Email me about a role, or send a message here." />
        </div>
      </main>
    </>
  );
}
