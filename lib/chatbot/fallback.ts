import * as a from "@/lib/chatbot/answers";
import { sideProjects, workProjects } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";

const allSkills = skillGroups.flatMap((group) => group.skills.map((s) => s.name));
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();

/** Whole-word match that ignores dots and case: "nextjs", "next js" and "Next.js" are the same. */
function mentions(message: string, term: string): boolean {
  const text = ` ${normalize(message)} `;
  const words = normalize(term);
  return text.includes(` ${words} `) || text.includes(` ${words.replaceAll(" ", "")} `);
}

/**
 * A looser guess from the site's own data, for a question with no ready answer (ready.ts) when the paid AI
 * has no key or fails.
 */
export function getFallbackReply(message: string): string {
  const has = (pattern: RegExp) => pattern.test(message.toLowerCase());

  const project = [...workProjects, ...sideProjects].find((p) => mentions(message, p.title));
  if (project) return a.projectAnswer(project);

  // Longest first, so "React Native" wins over "React".
  const skill = [...allSkills]
    .sort((x, y) => y.length - x.length)
    .find((name) => mentions(message, name));
  if (skill) return a.skillAnswer(skill);

  if (has(/music|song|listen|playlist|band|artist/)) return a.music;
  // Projects go to the projects answer below, even when they are called hobby projects.
  if (!has(/project/) && has(/hobb|outside|free time|fun|game|gaming|travel|motorcycle|3d print|\bpcs?\b/)) return a.offWork;
  if (has(/contact|email|phone|reach|hire|touch|message|available|availability/)) return a.hire;
  if (has(/award|recognition/)) return a.honors;
  if (has(/education|degree|university|college|stud(y|ied)|school/)) return a.studies;
  if (has(/testimonial|recommend|people say|colleague|review/)) return a.references;
  if (has(/skill|tech|stack|framework|language|tool/)) return a.skills;
  if (has(/project|built|portfolio/)) return a.projects;
  if (has(/experience|work|job|career|company|webdev200|freelance/)) return a.experience;
  if (has(/resume|résumé|\bcv\b/)) return a.resume;
  if (has(/who|about|christian|introduce|where|locat|based/)) return a.who;
  return a.unknown;
}
