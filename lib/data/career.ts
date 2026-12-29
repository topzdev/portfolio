export type Job = {
  title: string;
  company: string;
  period: string;
  points: string[];
};

export const jobs: Job[] = [
  {
    title: "Full-stack web developer",
    company: "WebDev200",
    period: "Aug 2020 to now",
    points: [
      "Build and maintain web and mobile apps in React, Next.js, Vue, Nuxt and Laravel.",
      "Work on an AI assistant for healthcare workers, on the web and on phones.",
      "Managed a job portal with video interviews, and helped build it.",
      "Led redesigns of client websites.",
      "Modernize older sites so they load faster, work on phones and are easier to maintain.",
      "Design for phones first and follow the WCAG accessibility guidelines.",
    ],
  },
  {
    title: "Freelance front-end developer",
    company: "Self-employed",
    period: "Feb 2018 to Aug 2020",
    points: [
      "Turned outdated websites into single-page apps with Vue and React.",
      "Built responsive interfaces from Photoshop and Figma designs.",
      "Improved speed and search visibility on more than three projects.",
    ],
  },
];

export const education = [
  {
    title: "BS in Information Technology",
    place: "Technological University of the Philippines",
    period: "2018 to 2022",
  },
  {
    title: "Information and Communication Technology",
    place: "Metropolitan Medical Center College of Arts Science and Technology",
    period: "2016 to 2018",
  },
];

export type Award = {
  title: string;
  from: string;
  year: string;
  /** The glass award on the desk. */
  plaque?: "innovation" | "service" | "excellence";
  /** Lines of a school certificate, as printed. */
  certificate?: {
    body: string[];
    paper?: string[];
    honor: string[];
    italic?: boolean;
    schoolYear?: string;
    medal?: boolean;
  };
};

const K12 = [
  "for showing sterling academic performance in all learning areas of the",
  "K-12 Basic Education Curriculum in accordance with the provisions of DepEd",
  "order No. 36, s. 2016, Policy Guidelines on Awards and Recognition",
  "for K-12 Basic Education Program and is therefore entitled to this",
];

export const awards: Award[] = [
  { title: "Technology & Automation Excellence Award", from: "WebDev200", year: "Jan 2026", plaque: "excellence" },
  { title: "5 Years of Dedicated Service", from: "WebDev200", year: "Feb 2026", plaque: "service" },
  { title: "Tech-Driven Innovation Award", from: "WebDev200", year: "Dec 2024", plaque: "innovation" },
  {
    title: "Best Capstone Project",
    from: "Medical supplies inventory system",
    year: "2018",
    certificate: {
      body: ["one of the researchers of the exemplary academic paper entitled,"],
      paper: ["“Computerized Inventory System for Medical Supplies of", "Metropolitan Medical Center”"],
      honor: ["Best Capstone Project"],
      schoolYear: "2017-2018",
    },
  },
  {
    title: "Best in Technical-Vocational",
    from: "ICT",
    year: "2018",
    certificate: {
      body: K12,
      honor: ["Best in Technical-Vocational", "(Information and Communication Technology)"],
      italic: true,
      schoolYear: "2017-2018",
    },
  },
  {
    title: "Academic Excellence Award with Honors",
    from: "Metropolitan Medical Center",
    year: "2017-2018",
    certificate: { body: K12, honor: ["Academic Excellence Award", "with Honors"], italic: true, schoolYear: "2017-2018", medal: true },
  },
];
