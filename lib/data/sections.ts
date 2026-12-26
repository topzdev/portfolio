import { tracks } from "@/lib/data/tracks";

/** Section anchors on the home page, shared by the nav and the assistant's links. */
export const SECTIONS = {
  work: "Work projects, each with role and stack",
  projects: "Side projects and source code",
  skills: "Tools, and the projects that used them",
  hobbies: "Gaming, PC building and travel, as small things to play with",
  ...(tracks.length > 0 ? { music: "Christian's favorite music, playable" } : {}),
  about: "Bio, experience, education, awards",
  testimonials: "What colleagues say",
  contact: "Contact form, email, phone and social links",
} as const;

export function isSectionId(id: string): boolean {
  return Object.hasOwn(SECTIONS, id);
}
