import { awards, education, jobs } from "@/lib/data/career";
import { hobbies } from "@/lib/data/hobbies";
import { profile } from "@/lib/data/profile";
import { projectsUsing, sideProjects, workProjects } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";
import { testimonials } from "@/lib/data/socials";
import { tracks } from "@/lib/data/tracks";

const allSkills = skillGroups.flatMap((group) => group.skills.map((s) => s.name));
const names = (items: { title: string }[]) => items.map((item) => item.title).join(", ");
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();

/** Whole-word match that ignores dots and case: "nextjs", "next js" and "Next.js" are the same. */
function mentions(message: string, term: string): boolean {
  const text = ` ${normalize(message)} `;
  const words = normalize(term);
  return text.includes(` ${words} `) || text.includes(` ${words.replaceAll(" ", "")} `);
}

/** Answers from the site's own data when no AI provider is set up or it fails. */
export function getFallbackReply(message: string): string {
  const has = (pattern: RegExp) => pattern.test(message.toLowerCase());

  const work = workProjects.find((p) => mentions(message, p.title));
  if (work) {
    return `**${work.title}:** ${work.description} Christian’s role was ${work.role.toLowerCase()}, using ${work.stack.join(", ")}.\n\n[See work](#work)`;
  }

  const side = sideProjects.find((p) => mentions(message, p.title));
  if (side) {
    const built = side.stack.length ? ` Built with ${side.stack.join(", ")}.` : "";
    const source = side.sourceUrl ? ` [Source code](${side.sourceUrl})` : "";
    return `**${side.title}:** ${side.description}${built}${source}\n\n[See side projects](#projects)`;
  }

  // Longest first, so "React Native" wins over "React".
  const skill = [...allSkills]
    .sort((a, b) => b.length - a.length)
    .find((name) => mentions(message, name));
  if (skill) {
    const used = projectsUsing(skill);
    const lines = [
      used.work.length ? `**Work:** ${names(used.work)}` : "",
      used.side.length ? `**Side projects:** ${names(used.side)}` : "",
    ].filter(Boolean);
    return lines.length
      ? `Christian has used ${skill} on:\n\n${lines.join("\n")}\n\n[See skills](#skills)`
      : `${skill} is one of Christian’s tools, though no project on this site is tagged with it.\n\n[See skills](#skills)`;
  }

  if (has(/music|song|listen|playlist|band|artist/)) {
    return tracks.length
      ? `Some of Christian’s favorites:\n\n${tracks.map((t) => `- ${t.title}${t.artist ? ` by ${t.artist}` : ""}`).join("\n")}\n\n[Play them](#music)`
      : "Christian hasn’t added any music to the site yet.";
  }
  if (has(/hobb|outside|free time|fun|game|gaming|travel|\bpcs?\b/)) {
    return `Outside work, Christian is into ${hobbies.map((h) => h.name[0].toLowerCase() + h.name.slice(1)).join(", ").replace(/, ([^,]*)$/, ", and $1")}.\n\n[Play around](#hobbies)`;
  }
  if (has(/contact|email|phone|reach|hire|touch|message|available|availability/)) {
    return `Email [${profile.email}](mailto:${profile.email}) or use the contact form. Christian is open to new opportunities.\n\n[Open the contact form](#contact)`;
  }
  if (has(/award|recognition/)) {
    return `${awards.map((a) => `- ${a.title}, ${a.from} (${a.year})`).join("\n")}\n\n[See experience](#about)`;
  }
  if (has(/education|degree|university|college|stud(y|ied)|school/)) {
    return `${education.map((e) => `- ${e.title}, ${e.place} (${e.period})`).join("\n")}\n\n[See education](#about)`;
  }
  if (has(/testimonial|recommend|people say|colleague|review/)) {
    return `${testimonials.map((t) => `- ${t.name}, ${t.position}`).join("\n")}\n\nThey’ve all written a recommendation. [Read them](#testimonials)`;
  }
  if (has(/skill|tech|stack|framework|language|tool/)) {
    return `${skillGroups.map((g) => `**${g.label}:** ${g.skills.map((s) => s.name).join(", ")}`).join("\n")}\n\n[See skills](#skills)`;
  }
  if (has(/project|built|portfolio/)) {
    return `**Work:** ${names(workProjects)}\n**Side projects:** ${names(sideProjects)}\n\n[See work](#work)`;
  }
  if (has(/experience|work|job|career|company|webdev200|freelance/)) {
    return `${jobs.map((j) => `**${j.title}, ${j.company}** (${j.period})\n${j.points.map((p) => `- ${p}`).join("\n")}`).join("\n\n")}\n\n[See experience](#about)`;
  }
  if (has(/resume|résumé|\bcv\b/)) {
    return `Here’s Christian’s [resume](${profile.resumeUrl}).`;
  }
  if (has(/who|about|christian|introduce|where|locat|based/)) {
    return `Christian Lugod is a full-stack web developer in ${profile.location}, with 8+ years of experience.\n\n[Read more](#about)`;
  }
  return "I can’t answer that one. Try asking about Christian’s projects, skills, experience or hobbies, or [send a message](#contact).";
}
