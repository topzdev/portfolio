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
      "Led redesigns of client websites that helped lift conversion rates by up to 200%.",
      "Modernize older sites so they load faster, work on phones and are easier to maintain.",
    ],
  },
  {
    title: "Freelance front-end developer",
    company: "Self-employed",
    period: "Feb 2018 to Aug 2020",
    points: [
      "Turned outdated websites into single-page apps with Vue and React.",
      "Built responsive interfaces from Photoshop and Figma designs.",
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
    place: "Metropolitan Medical Center College of Art, Sciences",
    period: "2016 to 2018",
  },
];

export const awards = [
  { title: "Technology & Automation Excellent Award", from: "WebDev200", year: "2025" },
  { title: "Tech-Driven Innovation Award", from: "WebDev200", year: "2024" },
  { title: "Best Capstone Project", from: "Medical supplies inventory system", year: "2018" },
  { title: "Best in Technical-Vocational", from: "ICT", year: "2018" },
];
