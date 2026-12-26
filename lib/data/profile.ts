export const profile = {
  name: "Christian Lugod",
  alias: "TopzDev",
  title: "Full-stack web developer",
  intro:
    "I’m a full-stack web developer in Metro Manila. Since 2018 I’ve been designing, building and looking after web apps with React, Next.js, Vue and Laravel.",
  bio: [
    "I work on projects from end to end: mockups in Figma, the interface, the API behind it, the deploy, and the maintenance that comes after. Most of that happens at WebDev200, where I’ve been since 2020.",
    "I studied Information Technology at the Technological University of the Philippines. These days I’m learning more about AI and machine learning.",
  ],
  location: "Mandaluyong, Metro Manila, Philippines",
  email: "christianlugod05@gmail.com",
  phone: "09286665903",
  resumeUrl: "/christian_lugod_resume.pdf",
  portraitPath: "/me_prsc2l",
  seo: {
    title: "Christian Lugod | Full-Stack Web Developer in Metro Manila",
    description:
      "Christian Lugod is a full-stack web developer in Metro Manila working with React, Next.js, Vue, Nuxt and Laravel. See projects, skills and experience, or ask the AI assistant.",
    ogImage: "/seo-cover.jpg",
    url: "https://topz.dev",
    twitterHandle: "_christop_",
  },
};

const CLOUDINARY_UPLOAD = "https://res.cloudinary.com/topzdev/image/upload";

/** Builds an optimized image URL from a path in the Cloudinary /portfolio folder. */
export function cloudinaryUrl(path: string, width = 800): string {
  return `${CLOUDINARY_UPLOAD}/c_limit,w_${width},f_auto,q_auto/portfolio${path}`;
}
