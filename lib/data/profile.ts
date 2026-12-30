import { pictureUrl } from "@/lib/pictureUrl";

export const profile = {
  name: "Christian Lugod",
  alias: "TopzDev",
  title: "Full-stack web developer",
  intro:
    "I’m a full-stack web developer in Metro Manila with over 8 years of experience. I design, build and look after web and mobile apps with React, Next.js, Vue and Laravel.",
  bio: [
    "I take a project from the first Figma mockup to the interface, the API behind it, the launch and the upkeep after. Since 2020 I’ve done that at WebDev200, on an AI assistant for healthcare workers, a job portal with video interviews and a blank shirt store.",
    "I build for phones first, and I care about speed, search and accessibility. I’ve also led redesigns of client websites.",
    "I studied Information Technology at the Technological University of the Philippines. These days I work with AI, both inside the products I build and as a tool while I write code.",
  ],
  location: "Mandaluyong, Metro Manila, Philippines",
  email: "christianlugod05@gmail.com",
  phone: "09286665903",
  resumeUrl: "/christian-lugod-resume-2026.pdf",
  portraitPath: "/me_prsc2l",
  seo: {
    title: "Christian Lugod | Full-Stack Web Developer in Metro Manila",
    description:
      "Full-stack web developer in Metro Manila using React, Next.js, Vue, Nuxt and Laravel. See my projects, skills and experience, or ask my AI assistant.",
    ogImage: "/seo-cover.jpg",
    url: "https://topz.dev",
    twitterHandle: "_christop_",
  },
};

const CLOUDINARY_UPLOAD = "https://res.cloudinary.com/topzdev/image/upload";

/** Builds an optimized image URL from a path in the Cloudinary /portfolio folder. */
export function cloudinaryUrl(path: string, width = 800): string {
  if (/^\/projects\/.*\.webp$/.test(path)) return pictureUrl(path);
  if (path.startsWith("data:") || /\.(svg|webp)$/.test(path)) return path; // our own files in /public, and inline icons such as the desk's
  return `${CLOUDINARY_UPLOAD}/c_limit,w_${width},f_auto,q_auto/portfolio${path}`;
}
