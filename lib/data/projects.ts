export type WorkProject = {
  id: string;
  title: string;
  kind: string;
  role: string;
  description: string;
  stack: string[];
  /** Only set when he has said he is still on it: the chat then speaks of his role in the present tense. */
  current?: boolean;
};

export type SideProject = {
  id: string;
  title: string;
  kind: string;
  description: string;
  stack: string[];
  /** Cloudinary path under /portfolio, or an .svg or .webp in /public */
  image?: string;
  /** Single screens in /public, clicked through in the popup. `image` stays the card's picture. */
  shots?: { src: string; alt: string }[];
  /** The screens are 16:9, not 16:10. */
  wide?: boolean;
  /** Backdrop taken from the project's own colours */
  backdrop: string;
  sourceUrl?: string;
  /** Only set this when the demo is really online. */
  liveUrl?: string;
};

export const NDA_NOTE = "Project names are not shown because of an NDA.";
/** Shown wherever the work projects are listed. The résumé (docs/resume.html) repeats it, and check-blog.ts keeps the two the same. */
export const WORK_NOTE = `These are a few highlights. I have worked on many more. ${NDA_NOTE}`;

/** Facts here come from the resume. Add outcomes and numbers when you can share them. */
export const workProjects: WorkProject[] = [
  {
    id: "shirt-ecommerce",
    title: "Blank Shirt Ecommerce",
    kind: "E-commerce",
    role: "Full-stack developer",
    description: "A store selling blank shirts.",
    stack: ["PHP", "Laravel", "CodeIgniter", "MySQL", "jQuery", "HTML", "CSS"],
    current: true,
  },
  {
    id: "video-job-portal",
    title: "Video Job Portal",
    kind: "Web app",
    role: "Project manager and full-stack developer",
    description: "A job portal where the interviews happen on video.",
    stack: ["Laravel", "PHP", "PostgreSQL", "React", "Next.js", "Tailwind CSS"],
  },
  {
    id: "health-assistant",
    title: "Healthcare AI Assistant",
    kind: "Web and mobile app",
    role: "Full-stack web and mobile developer",
    description:
      "An AI assistant for healthcare workers, on the web and on their phones.",
    stack: ["NestJS", "LLMs", "React", "React Native", "Expo", "Next.js", "Tailwind CSS"],
  },
  {
    id: "employee-tool",
    title: "Employee Management Tool",
    kind: "Internal tool",
    role: "Full-stack developer",
    description: "An internal tool for managing employees.",
    stack: ["Laravel", "PHP", "PostgreSQL", "Vue", "Nuxt", "Tailwind CSS"],
  },
];

/** Stacks were read from each repository's package files. */
export const sideProjects: SideProject[] = [
  {
    id: "agent-status-lights",
    title: "Agent Status Lights",
    kind: "Open-source Windows tool",
    description:
      "Your PC’s lights and speakers tell you what your AI coding agents are doing. When T3 Code, Claude Code or ChatGPT desktop finishes or needs you, the lights change color for a moment and a sound plays.",
    stack: ["Python", "HTML", "CSS", "JavaScript"],
    image: "/projects/agent-status-lights.webp",
    backdrop: "#0b1016",
    sourceUrl: "https://github.com/topzdev/agent-status-lights",
    shots: [
      { src: "/projects/agent-status-lights-1.webp", alt: "The Statuses page: each status with its colour, light and sound switches and a Try button" },
      { src: "/projects/agent-status-lights-2.webp", alt: "The Sounds page with the list of sound packs" },
      { src: "/projects/agent-status-lights-3.webp", alt: "The Apps and lights page: which apps to listen to and which lights to use" },
      { src: "/projects/agent-status-lights-4.webp", alt: "The Behaviour page: how long a colour shows and quiet hours" },
      { src: "/projects/agent-status-lights-5.webp", alt: "The Activity page listing recent status changes" },
    ],
  },
  {
    id: "homeofdevs",
    title: "HomeOfDevs",
    kind: "Community site",
    description:
      "A place for developers to post their portfolios, get featured, and find ideas in other people’s.",
    stack: ["React", "Next.js", "PostgreSQL", "Tailwind CSS"],
    image: "/projects/all/homeofdevs_qqgfbk",
    backdrop: "#101a33",
    shots: [
      { src: "/projects/homeofdevs-1.webp", alt: "The home page with the latest portfolios" },
      { src: "/projects/homeofdevs-2.webp", alt: "The Explore page with skill and tech filters" },
      { src: "/projects/homeofdevs-3.webp", alt: "One developer’s portfolio with desktop and phone previews" },
      { src: "/projects/homeofdevs-4.webp", alt: "The Portfolio of the Day page" },
      { src: "/projects/homeofdevs-5.webp", alt: "A signed-in profile and its settings" },
    ],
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
    shots: [
      { src: "/projects/linktree-clone-1.webp", alt: "The landing page, where you claim a username" },
      { src: "/projects/linktree-clone-2.webp", alt: "The sign in form" },
      { src: "/projects/linktree-clone-3.webp", alt: "The links editor with a live phone preview" },
      { src: "/projects/linktree-clone-4.webp", alt: "The theme gallery" },
      { src: "/projects/linktree-clone-5.webp", alt: "Custom background and button styles" },
      { src: "/projects/linktree-clone-6.webp", alt: "Social icons and where they sit" },
      { src: "/projects/linktree-clone-7.webp", alt: "A public profile page" },
    ],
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
    wide: true,
    shots: [
      { src: "/projects/knovie-1.webp", alt: "The home page featuring one movie" },
      { src: "/projects/knovie-2.webp", alt: "Discover movies, with filters and a grid of posters" },
      { src: "/projects/knovie-3.webp", alt: "A movie page with its rating and trailer button" },
      { src: "/projects/knovie-4.webp", alt: "The list of movies you liked" },
      { src: "/projects/knovie-5.webp", alt: "The list of people" },
      { src: "/projects/knovie-6.webp", alt: "A show page with its current season and related shows" },
      { src: "/projects/knovie-7.webp", alt: "A title's picture gallery" },
    ],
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
    wide: true,
    shots: [
      { src: "/projects/pc-master-1.webp", alt: "The store home page with a banner" },
      { src: "/projects/pc-master-2.webp", alt: "Components and motherboards on the home page" },
      { src: "/projects/pc-master-3.webp", alt: "The components menu" },
      { src: "/projects/pc-master-4.webp", alt: "A category page listing motherboards" },
      { src: "/projects/pc-master-5.webp", alt: "A graphics card's product page" },
      { src: "/projects/pc-master-6.webp", alt: "The shopping cart with its order summary" },
      { src: "/projects/pc-master-7.webp", alt: "The wishlist" },
    ],
  },
  {
    id: "tup-voting",
    title: "TUP Voting System",
    kind: "Capstone project",
    description:
      "Online elections for student organizations at the Technological University of the Philippines Manila.",
    stack: ["Vue", "Nuxt", "Node.js", "TypeScript", "PostgreSQL"],
    image: "/projects/tup-voting.webp",
    backdrop: "#8e1f2f",
    sourceUrl: "https://github.com/topzdev/tup-voting-sytem",
    shots: [
      { src: "/projects/tup-voting-1.webp", alt: "A voter's ballot with candidates for President and Vice President" },
      { src: "/projects/tup-voting-2.webp", alt: "The admin overview of a running election, with counts of voters who took part, candidates, parties and positions" },
      { src: "/projects/tup-voting-3.webp", alt: "Election results for President, with the winner, a vote table and a donut chart" },
      { src: "/projects/tup-voting-4.webp", alt: "The admin voter list with made-up demo students" },
      { src: "/projects/tup-voting-5.webp", alt: "The voter login screen, asking for a voter ID and PIN" },
      { src: "/projects/tup-voting-6.webp", alt: "The ballot on a phone" },
      { src: "/projects/tup-voting-7.webp", alt: "The admin candidate list with each person's position and party" },
    ],
  },
  {
    id: "viewport-grid",
    title: "Viewport Grid",
    kind: "Chrome extension",
    description:
      "Shows one website at several screen sizes, side by side, in a single workspace.",
    stack: ["React", "TypeScript"],
    image: "/projects/viewport-grid.webp",
    backdrop: "#0570b5",
    sourceUrl: "https://github.com/topzdev/device-grid",
    shots: [
      { src: "/projects/viewport-grid-1.webp", alt: "Viewport Grid showing one page on an iPhone, a Pixel, an iPad and a desktop screen side by side, with the device list on the left" },
      { src: "/projects/viewport-grid-2.webp", alt: "My 3D home page previewed on three iPhones and a 1440-wide desktop screen" },
      { src: "/projects/viewport-grid-3.webp", alt: "My blog on four phones, each inside an iPhone Safari or Android Chrome frame" },
      { src: "/projects/viewport-grid-4.webp", alt: "The workspace in its light theme with two phones and a tablet" },
      { src: "/projects/viewport-grid-5.webp", alt: "The toolbar popup with a website address, recent pages and a saved workspace" },
      { src: "/projects/viewport-grid-6.webp", alt: "A phone and a tablet turned to landscape beside an upright phone" },
      { src: "/projects/viewport-grid-7.webp", alt: "The form for adding a custom device size" },
    ],
  },
  {
    id: "shareitinerary",
    title: "Shareitinerary",
    kind: "Travel site",
    description: "Travel stories and itineraries, shared by the people who took the trip.",
    stack: [],
    image: "/projects/all/proj_sharetinerary_x0cqjn",
    backdrop: "#c98a3d",
    wide: true,
    shots: [
      { src: "/projects/shareitinerary-1.webp", alt: "The home page with a destination search" },
      { src: "/projects/shareitinerary-2.webp", alt: "Popular travel destinations" },
      { src: "/projects/shareitinerary-3.webp", alt: "Featured and recently added itineraries" },
      { src: "/projects/shareitinerary-4.webp", alt: "One itinerary with its ratings" },
      { src: "/projects/shareitinerary-5.webp", alt: "Travel articles" },
      { src: "/projects/shareitinerary-6.webp", alt: "The log in box" },
      { src: "/projects/shareitinerary-7.webp", alt: "The About Us page" },
    ],
  },
  {
    id: "luzon-tsc",
    title: "Luzon TSC",
    kind: "Organization site",
    description: "A website for a transport cooperative in Luzon, with accounts and a route map.",
    stack: [],
    image: "/projects/all/proj_tsc_ggaleu",
    backdrop: "#26415f",
    wide: true,
    shots: [
      { src: "/projects/luzon-tsc-1.webp", alt: "The home page with pick-up and destination fields" },
      { src: "/projects/luzon-tsc-2.webp", alt: "The About page with mission and vision" },
      { src: "/projects/luzon-tsc-3.webp", alt: "The How it Works page" },
      { src: "/projects/luzon-tsc-4.webp", alt: "The route map with trip details" },
      { src: "/projects/luzon-tsc-5.webp", alt: "The Contact Us page with a map" },
      { src: "/projects/luzon-tsc-6.webp", alt: "The sign in page" },
      { src: "/projects/luzon-tsc-7.webp", alt: "The account sign-up form" },
    ],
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
    wide: true,
    shots: [
      { src: "/projects/brocode-1.webp", alt: "The store home page" },
      { src: "/projects/brocode-2.webp", alt: "Men’s clothing with filters" },
      { src: "/projects/brocode-3.webp", alt: "A product page with colour, size and quantity" },
      { src: "/projects/brocode-4.webp", alt: "The shopping cart" },
      { src: "/projects/brocode-5.webp", alt: "Checkout with a cart summary" },
      { src: "/projects/brocode-6.webp", alt: "The customer register page" },
      { src: "/projects/brocode-7.webp", alt: "The customer log in page" },
    ],
  },
];

export function projectsUsing(skill: string) {
  return {
    work: workProjects.filter((project) => project.stack.includes(skill)),
    side: sideProjects.filter((project) => project.stack.includes(skill)),
  };
}
