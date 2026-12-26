export type WorkProject = {
  id: string;
  title: string;
  kind: string;
  role: string;
  description: string;
  stack: string[];
  url?: string;
};

export type SideProject = {
  id: string;
  title: string;
  kind: string;
  description: string;
  stack: string[];
  /** Cloudinary path under /portfolio */
  image?: string;
  /** Backdrop taken from the project's own colours */
  backdrop: string;
  sourceUrl?: string;
  /** Only set this when the demo is really online. */
  liveUrl?: string;
};

/** Facts here come from the resume. Add outcomes and numbers when you can share them. */
export const workProjects: WorkProject[] = [
  {
    id: "gonurse",
    title: "GoNurse",
    kind: "Web and mobile app",
    role: "Full-stack web and mobile developer",
    description:
      "An AI assistant for doctors and nurses, on the web and on their phones.",
    stack: ["NestJS", "LLMs", "React", "React Native", "Expo", "Next.js", "Tailwind CSS"],
  },
  {
    id: "vdoworks",
    title: "VDOWorks",
    kind: "Job portal",
    role: "Project manager and full-stack developer",
    description: "A job portal where the interviews happen on video.",
    stack: ["Laravel", "PHP", "PostgreSQL", "React", "Next.js", "Tailwind CSS"],
  },
  {
    id: "bulkapparel",
    title: "BulkApparel",
    kind: "E-commerce",
    role: "Full-stack developer",
    description: "A US store selling blank clothing in bulk.",
    stack: ["PHP", "Laravel", "CodeIgniter", "MySQL", "jQuery", "HTML", "CSS"],
    url: "https://bulkapparel.com",
  },
  {
    id: "hris",
    title: "HRIS",
    kind: "Internal tool",
    role: "Full-stack developer",
    description: "Employee management tools for WebDev200.",
    stack: ["Laravel", "PHP", "PostgreSQL", "Vue", "Nuxt", "Tailwind CSS"],
  },
];

/** Stacks were read from each repository's package files. */
export const sideProjects: SideProject[] = [
  {
    id: "homeofdevs",
    title: "HomeOfDevs",
    kind: "Community site",
    description:
      "A place for developers to post their portfolios, get featured, and find ideas in other people’s.",
    stack: ["React", "Next.js", "PostgreSQL", "Tailwind CSS"],
    image: "/projects/all/homeofdevs_qqgfbk",
    backdrop: "#101a33",
  },
  {
    id: "linktree-clone",
    title: "Linktree Clone",
    kind: "Full-stack practice",
    description:
      "One page for all your links, with custom themes, social icons and a live phone preview.",
    stack: ["Next.js", "React", "TypeScript", "Laravel", "PHP", "Tailwind CSS"],
    image: "/projects/all/linktree-clone_ktfxzc",
    backdrop: "#f7a14b",
    sourceUrl: "https://github.com/topzdev/linktree-clone",
  },
  {
    id: "knovie",
    title: "Knovie",
    kind: "Movie browser",
    description:
      "Look up movies and shows, browse seasons, and keep a list of the ones you like. Uses the MovieDB API.",
    stack: ["Vue", "Nuxt", "JavaScript"],
    image: "/projects/all/proj_knowvie_hi2qyh",
    backdrop: "#12363d",
    sourceUrl: "https://github.com/topzdev/knovie",
  },
  {
    id: "pc-master",
    title: "PC Master",
    kind: "University project",
    description:
      "An online store for PC parts, from browsing components to cart and wishlist. Built for a human-computer interaction class.",
    stack: ["React", "Node.js", "MongoDB", "JavaScript"],
    image: "/projects/all/proj_pcmaster_f0xrlx",
    backdrop: "#f5b81f",
    sourceUrl: "https://github.com/topzdev/pcmaster-eccommerce",
  },
  {
    id: "tup-voting",
    title: "TUP Voting System",
    kind: "Capstone project",
    description:
      "Online elections for student organizations at the Technological University of the Philippines Manila.",
    stack: ["Vue", "Nuxt", "Node.js", "TypeScript", "PostgreSQL"],
    backdrop: "#8e1f2f",
    sourceUrl: "https://github.com/topzdev/tup-voting-sytem",
  },
  {
    id: "viewport-grid",
    title: "Viewport Grid",
    kind: "Chrome extension",
    description:
      "Shows one website at several screen sizes, side by side, in a single workspace.",
    stack: ["React", "TypeScript"],
    backdrop: "#0570b5",
    sourceUrl: "https://github.com/topzdev/device-grid",
  },
  {
    id: "shareitinerary",
    title: "Shareitinerary",
    kind: "Travel site",
    description: "Travel stories and itineraries, shared by the people who took the trip.",
    stack: [],
    image: "/projects/all/proj_sharetinerary_x0cqjn",
    backdrop: "#c98a3d",
  },
  {
    id: "luzon-tsc",
    title: "Luzon TSC",
    kind: "Organization site",
    description: "A website for a transport cooperative in Luzon, with accounts and a route map.",
    stack: [],
    image: "/projects/all/proj_tsc_ggaleu",
    backdrop: "#26415f",
  },
  {
    id: "brocode",
    title: "Brocode",
    kind: "Front-end build",
    description: "The front end of a men’s clothing store, from collections to checkout.",
    stack: ["HTML", "CSS", "JavaScript"],
    image: "/projects/all/proj_brocode_q6fknk",
    backdrop: "#6d6a68",
    sourceUrl: "https://github.com/topzdev/brocode-ecommerce",
  },
];

export function projectsUsing(skill: string) {
  return {
    work: workProjects.filter((project) => project.stack.includes(skill)),
    side: sideProjects.filter((project) => project.stack.includes(skill)),
  };
}
