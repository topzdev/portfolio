import { awards, education, jobs } from "@/lib/data/career";
import { hobbies } from "@/lib/data/hobbies";
import { profile } from "@/lib/data/profile";
import { NDA_NOTE, sideProjects, workProjects } from "@/lib/data/projects";
import { SECTIONS } from "@/lib/data/sections";
import { skillGroups } from "@/lib/data/skills";
import { contactLinks, socialLinks, testimonials } from "@/lib/data/socials";
import { tracks } from "@/lib/data/tracks";

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const stack = (items: string[]) => (items.length ? ` Built with ${items.join(", ")}.` : "");

/** Everything the assistant may use, built from the same data the page renders. */
export const PORTFOLIO_CONTEXT = `
NAME: ${profile.name} (online: ${profile.alias})
TITLE: ${profile.title}
LOCATION: ${profile.location}
EXPERIENCE: 8+ years, since February 2018
RESUME: [Resume (PDF)](${profile.resumeUrl})

ABOUT:
${profile.bio.join("\n")}

JOBS:
${jobs.map((job) => `${job.title}, ${job.company}, ${job.period}\n${list(job.points)}`).join("\n\n")}

WORK PROJECTS (a few highlights, Christian has worked on many more. ${NDA_NOTE}):
${list(workProjects.map((p) => `${p.title} (${p.kind}). ${p.description} Role: ${p.role}.${stack(p.stack)}`))}

HOBBY PROJECTS (also called side projects):
${list(sideProjects.map((p) => `${p.title} (${p.kind}). ${p.description}${stack(p.stack)}${p.sourceUrl ? ` Source: ${p.sourceUrl}` : ""}${p.liveUrl ? ` Demo: ${p.liveUrl}` : ""}`))}

SKILLS:
${list(skillGroups.map((group) => `${group.label}: ${group.skills.map((s) => s.name).join(", ")}`))}
- Also: REST APIs, SEO, performance work, WCAG accessibility, Git, Vercel, Netlify

EDUCATION:
${list(education.map((e) => `${e.title}, ${e.place}, ${e.period}`))}

AWARDS:
${list(awards.map((a) => `${a.title}, ${a.from}, ${a.year}`))}

HOBBIES:
${list(hobbies.map((h) => (h.note ? `${h.name}: ${h.note}` : h.name)))}

FAVORITE MUSIC:
${tracks.length ? list(tracks.map((t) => (t.artist ? `${t.title} by ${t.artist}` : t.title))) : "- Not listed yet"}

TESTIMONIALS:
${list(testimonials.map((t) => `${t.name} (${t.position}): "${t.quote}"`))}

CONTACT:
${list([...contactLinks, ...socialLinks].map((link) => `${link.label}: ${link.url}`))}

PAGE SECTIONS YOU CAN LINK TO:
${list(Object.entries(SECTIONS).map(([id, what]) => `#${id}: ${what}`))}
`.trim();
