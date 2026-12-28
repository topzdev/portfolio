import { GLYPHS } from "@/components/draft/setup/glyphs";

export type Skill = {
  /** Must match the names used in a project's `stack` to be linked to it. */
  name: string;
  /** Cloudinary path under /portfolio */
  icon?: string;
};

/** The desk's own app icon as an SVG data URL, so these chips match the pretend apps. */
export function deskIcon(name: string): string {
  const [back, front, line, filled] = GLYPHS[name];
  const shape = filled
    ? `<path d="${line}" fill="${front}" fill-rule="evenodd" transform="translate(${12 - 12 * filled} ${12 - 12 * filled}) scale(${filled})"/>`
    : `<path d="${line}" fill="none" stroke="${front}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="5" fill="${back}"/>${shape}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export type SkillGroup = { label: string; skills: Skill[] };

export const skillGroups: SkillGroup[] = [
  {
    label: "Interfaces",
    skills: [
      { name: "React", icon: "/icons/icon_react_xnelsh" },
      { name: "Next.js", icon: "/icons/icon_nextjs_t8gyda" },
      { name: "Vue", icon: "/icons/icon_vue_jhkfs6" },
      { name: "Nuxt", icon: "/icons/icon_nuxt_mcbcyd" },
      { name: "TypeScript", icon: "/icons/icon_typescript_fld2yp" },
      { name: "JavaScript", icon: "/icons/icon_javascript_dfxxqk" },
      { name: "Tailwind CSS", icon: "/icons/icon_tailwind-css_iw8ufr" },
      { name: "HTML", icon: "/icons/icon_html_iatcnq" },
      { name: "CSS", icon: "/icons/icon_css_pnlbyb" },
      { name: "SCSS", icon: "/icons/icon_sass_pbvayy" },
      { name: "jQuery", icon: "/icons/icon_jquery_rp7qwu" },
    ],
  },
  {
    label: "Mobile",
    skills: [
      { name: "React Native", icon: "/icons/icon_react_xnelsh" },
      { name: "Expo", icon: "/icons/icon_expo_wspzok" },
    ],
  },
  {
    label: "Servers and data",
    skills: [
      { name: "Laravel", icon: "/icons/icon_laravel_xtmrqn" },
      { name: "PHP", icon: "/icons/icon_php_xouhs3" },
      { name: "Node.js", icon: "/icons/icon_nodejs_rii0or" },
      { name: "NestJS", icon: "/icons/nestjs.svg" },
      { name: "AdonisJS", icon: "/icons/adonis_jdvxsq" },
      { name: "PostgreSQL", icon: "/icons/icon_postgresql_yg7kxl" },
      { name: "MySQL", icon: "/icons/mysql.svg" },
      { name: "MongoDB", icon: "/icons/mongodb.svg" },
    ],
  },
  {
    label: "Design, cloud and AI",
    skills: [
      { name: "Figma", icon: "/icons/icon_figma_qijjss" },
      { name: "Docker", icon: "/icons/docker_vnzxw4" },
      { name: "AWS", icon: "/icons/aws.svg" },
      { name: "Google Cloud", icon: "/icons/google-cloud.svg" },
      { name: "LLMs", icon: "/icons/ai_f5zcc6" },
      { name: "Claude", icon: deskIcon("Claude") },
      { name: "Grok Build", icon: deskIcon("Grok Bot") },
      { name: "ChatGPT", icon: deskIcon("ChatGPT") },
    ],
  },
];
