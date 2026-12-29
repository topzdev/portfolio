/**
 * The ready-made answers, built from the same data the page renders and from the blog posts.
 * Only Markdown the chat can show: **bold**, "- " bullets and [links](url). Which question gets which is in ready.ts.
 */
import { KOFI } from "@/components/draft/deskApps";
import { awards, education, jobs } from "@/lib/data/career";
import { hobbies } from "@/lib/data/hobbies";
import { nextTrips } from "@/lib/data/me";
import { albums } from "@/lib/data/photos";
import { pcSpecs } from "@/lib/data/pc";
import { profile } from "@/lib/data/profile";
import { NDA_NOTE, projectsUsing, sideProjects, workProjects, type SideProject, type WorkProject } from "@/lib/data/projects";
import { skillGroups } from "@/lib/data/skills";
import { contactLinks, socialLinks, testimonials } from "@/lib/data/socials";
import { FAVOURITES_PLAYLIST, tracks } from "@/lib/data/tracks";

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const names = (items: { title: string }[]) => items.map((item) => item.title).join(", ");
const sentence = (items: string[]) => items.join(", ").replace(/, ([^,]*)$/, " and $1");
const answer = (...blocks: string[]) => blocks.filter(Boolean).join("\n\n");

const [webdev200, freelance] = jobs;
const email = `[${profile.email}](mailto:${profile.email})`;
const phone = `[${contactLinks[1].label}](${contactLinks[1].url})`;
const social = (label: string) => socialLinks.find((link) => link.label === label)!.url;
const skillsIn = (label: string) => skillGroups.find((group) => group.label === label)!.skills.map((skill) => skill.name);
const pc = (label: string) => pcSpecs.find((spec) => spec.label === label)!.value;

const readDesk = "[Read about the desk](/blog/my-desk-setup)";
const seeAbout = "[See experience](#about)";
const seeSkills = "[See skills](#skills)";

export function projectAnswer(project: WorkProject | SideProject, asked: { source?: boolean; demo?: boolean; stack?: boolean } = {}) {
  const work = "role" in project;
  const source = "sourceUrl" in project ? project.sourceUrl : undefined;
  const demo = "liveUrl" in project ? project.liveUrl : undefined;
  return answer(
    `**${project.title}** (${project.kind})\n${project.description}`,
    bullets(
      [
        !work ? "" : project.current ? `Christian’s role is ${project.role.toLowerCase()}` : `Role: ${project.role}`,
        project.stack.length ? `Built with ${project.stack.join(", ")}` : asked.stack ? "The site doesn’t list its tools" : "",
        source ? `[Source code](${source})` : asked.source ? "The site doesn’t link its source code" : "",
        demo ? `[Live demo](${demo})` : asked.demo ? "The site doesn’t link a live demo" : "",
      ].filter(Boolean),
    ),
    work ? "[See work](#work)" : "[See hobby projects](#hobby)",
  );
}

export function skillAnswer(skill: string) {
  const used = projectsUsing(skill);
  const lines = [
    used.work.length ? `**Work:** ${names(used.work)}` : "",
    used.side.length ? `**Hobby projects:** ${names(used.side)}` : "",
  ].filter(Boolean);
  return lines.length
    ? answer(`Christian has used ${skill} on:`, bullets(lines), seeSkills)
    : answer(`${skill} is one of Christian’s tools, though no project on this site is tagged with it.`, seeSkills);
}

const CHAT_WORK_NOTE = `These are a few highlights. Christian has worked on many more. ${NDA_NOTE}`;
export const nda = answer(NDA_NOTE, "[See work](#work)");
export const projects = answer(
  `**Work**\n${bullets(workProjects.map((p) => `**${p.title}:** ${p.description}`))}`,
  CHAT_WORK_NOTE,
  `**Hobby projects**\n${names(sideProjects)}`,
  "Ask about any of them by name. [See projects](#projects)",
);
export const workOnly = answer(
  `**Work projects**\n${bullets(workProjects.map((p) => `**${p.title}:** ${p.description}`))}`,
  CHAT_WORK_NOTE,
  "[See work](#work)",
);
export const hobbyProjects = answer(
  `**Hobby projects**\n${bullets(sideProjects.map((p) => `**${p.title}:** ${p.kind}`))}`,
  "[See hobby projects](#hobby)",
);
export const openSource = answer(
  `These hobby projects have public code:\n${bullets(sideProjects.filter((p) => p.sourceUrl).map((p) => `[${p.title}](${p.sourceUrl})`))}`,
  `[His GitHub](${social("GitHub")})`,
);

export const skills = answer(
  "Christian mainly builds with **React, Next.js, Vue and Laravel**.",
  bullets(skillGroups.map((g) => `**${g.label}:** ${g.skills.map((s) => s.name).join(", ")}`)),
  seeSkills,
);
export const frontend = answer(`**Front end:** ${skillsIn("Interfaces").join(", ")}.`, seeSkills);
export const backend = answer(`**Servers and data:** ${skillsIn("Servers and data").join(", ")}. Also REST APIs.`, seeSkills);
export const databases = answer("**Databases:** PostgreSQL, MySQL and MongoDB.", seeSkills);
export const mobile = answer(
  `Yes. Christian builds mobile apps with ${sentence(skillsIn("Mobile"))}. The **Healthcare AI Assistant**, one of his work projects, runs on the web and on phones.`,
  "[See work](#work)",
);
export const design = answer(
  "Christian takes a project from the first Figma mockup to the interface, the API, the launch and the upkeep. He builds for phones first.",
  seeSkills,
);
export const cloud = answer("Christian’s tools include Docker, AWS and Google Cloud, and he has used Vercel and Netlify.", seeSkills);
export const accessibility = answer("Christian designs for phones first and follows the WCAG accessibility guidelines.", seeAbout);
export const seo = answer(
  "Christian cares about speed, search and accessibility. As a freelancer he improved speed and search visibility on more than three projects.",
  seeAbout,
);
export const ai = answer(
  "Christian works with AI in two ways:",
  bullets([
    "**Inside products:** an AI assistant for healthcare workers, and other LLM features",
    "**While coding:** Claude, Grok Build and ChatGPT are on his tools list",
  ]),
  "[How he builds with AI](/blog/building-with-ai-coding-tools)",
);

export const who = answer(
  `**${profile.name}** is a full-stack web developer in ${profile.location}, with 8+ years of experience.`,
  "He builds web and mobile apps with React, Next.js, Vue and Laravel, and works at WebDev200.",
  "[Read more](#about)",
);
export const name = `His name is **${profile.name}**. Online he goes by **${profile.alias}**.`;
export const location = answer(`Christian is based in **${profile.location}**.`, "He’s open to full-time remote or hybrid roles.");
export const currentJob = answer(
  `**${webdev200.title}, ${webdev200.company}** (${webdev200.period})`,
  bullets(webdev200.points),
  seeAbout,
);
export const experience = answer(
  "Christian has **8+ years** of experience, since February 2018.",
  bullets(jobs.map((job) => `**${job.company}:** ${job.title}, ${job.period}`)),
  seeAbout,
);
export const freelancing = answer(
  `**${freelance.title}** (${freelance.period})`,
  bullets(freelance.points),
  "For a project today, [send him a message](#contact).",
);
export const journey = answer(
  "Christian started as a freelance front-end developer in February 2018, and joined WebDev200 in August 2020. He studied IT from 2018 to 2022, so the two overlapped.",
  "[Read the whole path](/blog/freelance-to-full-time)",
);
export const studies = answer(bullets(education.map((e) => `**${e.title}**, ${e.place} (${e.period})`)), "[See education](#about)");
export const honors = answer(
  `Awards and school certificates:\n${bullets(awards.map((a) => `**${a.title}**, ${a.from} (${a.year})`))}`,
  seeAbout,
);
export const capstone = answer(
  "Christian has two capstone projects:",
  bullets([
    "**Computerized inventory system for medical supplies** (ICT studies): won Best Capstone Project, 2017-2018",
    "**TUP Voting System** (university): online elections for student organizations",
  ]),
  "[Read more](/blog/freelance-to-full-time)",
);
export const references = answer(
  `These people wrote a recommendation:\n${bullets(testimonials.map((t) => `**${t.name}**, ${t.position}`))}`,
  "[Read them](#testimonials)",
);

export const hire = answer(
  "Christian is **open to new opportunities**, including full-time remote or hybrid roles.",
  bullets([`Email ${email}`, "[Send a message](#contact)", "[Highlights and work history](/hire)"]),
);
export const rates = answer("The site doesn’t list rates or salary. Please ask him directly.", bullets([`Email ${email}`, "[Send a message](#contact)"]));
export const contact = answer(bullets([`**Email:** ${email}`, `**Phone:** ${phone}`]), "[Open the contact form](#contact)");
export const socials = answer(bullets(socialLinks.map((link) => `[${link.label}](${link.url})`)), "[Contact him](#contact)");
export const github = answer(`Christian’s code is on [GitHub](${social("GitHub")}).`, "[See hobby projects](#hobby)");
export const linkedin = `Here’s Christian on [LinkedIn](${social("LinkedIn")}).`;
export const instagram = `Here’s Christian on [Instagram](${social("Instagram")}).`;
export const facebook = `Here’s Christian on [Facebook](${social("Facebook")}).`;
export const resume = `Here’s Christian’s [resume (PDF)](${profile.resumeUrl}).`;

export const offWork = answer(
  `Outside work, Christian is into:\n${bullets(hobbies.map((h) => (h.note ? `${h.name}: ${h.note}` : h.name)))}`,
  "Ask about his desk, PC or music.",
);
export const gaming = answer(
  "Gaming is one of Christian’s hobbies, but the site doesn’t say which games he plays.",
  "He games with the Logitech G Pro X Superlight, a HyperX headset and an 8BitDo Ultimate 2 gamepad.",
  readDesk,
);
export const miniGames = answer(
  "The 3D desk has three small games on the big screen:",
  bullets(["**Pack my bag:** catch my things, dodge the bugs", "**Typing game:** type the lines as fast as you can", "**Fast hands:** hit the yellow square"]),
  "[Open the 3D desk](/setup)",
);
export const travel = answer(
  `Travel and the outdoors is one of Christian’s hobbies. He has photos from ${albums.length} places in the Philippines, such as ${sentence(albums.slice(0, 4).map(({ place }) => place))}.`,
  `Next on his list: ${sentence(nextTrips.map(({ place }) => place))}.`,
  "[See the photos on a map](/me)",
);
export const music = tracks.length
  ? answer(`Some of Christian’s favorites:\n${bullets(tracks.map((t) => (t.artist ? `${t.title} by ${t.artist}` : t.title)))}`, "[Play them](#music)")
  : FAVOURITES_PLAYLIST
    ? answer(
        `Christian’s favorite songs are in his [YouTube Music playlist](https://music.youtube.com/playlist?list=${FAVOURITES_PLAYLIST}).`,
        "You can also play them from the 3D desk on the home page.",
      )
    : "Christian hasn’t added any music to the site yet.";
export const reading = answer("On the 3D desk, Christian shares what he reads: Bible verses and lines from **Mastery** by Robert Greene.");
export const coffee = answer(
  "His favorite is Cafe Mocha, from Bo’s or Starbucks.",
  `[Buy him a coffee on Ko-fi](${KOFI})`,
);

export const deskSetup = answer(
  "**On Christian’s desk**",
  bullets([
    "**Desk:** Flexispot E7 standing desk, acacia top",
    "**Chair:** Sihoo M57",
    "**Screens:** ASUS VG34VQL3A (34″) and Samsung LS24F32xG (upright)",
    "**Keyboard and mouse:** Keychron K6, Logitech G Pro X Superlight",
    "**Sound:** Edifier MR3 speakers, HyperX Cloud III S headset",
    "**PC:** Core i7-12700K, RTX 3070 Ti, 32 GB",
  ]),
  readDesk,
);
export const pcSetup = answer("**Christian’s PC**", bullets(pcSpecs.map(({ label, value }) => `**${label}:** ${value}`)), readDesk);

const gear = (text: string) => answer(text, readDesk);
export const monitors = gear(
  "Christian uses two screens:\n- **Main:** ASUS VG34VQL3A, 34 inches, wide and curved\n- **Second:** Samsung LS24F32xG, about 24 inches, turned upright",
);
export const keyboard = gear("His keyboard is a **Keychron K6**, a small one with 68 keys.");
export const mouse = gear("His mouse is a **Logitech G Pro X Superlight**, for work and for games.");
export const mousepad = gear("His mousepad is an **Alpha Unltd** one, big enough for the keyboard and the mouse.");
export const chair = gear("He sits on a **Sihoo M57** chair, with a mesh seat and back.");
export const deskItself = gear("A **Flexispot E7** standing desk frame, with a custom acacia wood top, 2 inches thick.");
export const speakers = gear("His speakers are **Edifier MR3**, one on each side of the screens.");
export const headset = gear("His headset is a **HyperX Cloud III S**, for work, games and music. He also has white earbuds.");
export const gamepad = gear("His gamepad is an **8BitDo Ultimate 2**.");
export const cameras = gear("He has two cameras:\n- **Meetings:** Logitech C270 webcam\n- **Filming the desk:** Insta360 Ace Pro 2");
export const lights = gear("A **Govee RGBIC** light strip on his wide monitor's arm, in step with the PC fans.");
export const echo = gear("An **Amazon Echo Dot** (5th generation), for the lights and music.");
export const phoneGear = answer(`He uses an **iPhone 15 Pro Max**. If you meant his number, it’s ${phone}.`, readDesk);
export const laptop = gear("The **MacBook Pro M5 Pro** (14-inch) in the 3D scene is on Christian’s wish list. It isn’t his yet.");
export const cpu = gear(`**Processor:** ${pc("CPU")}.`);
export const gpu = gear(`**Graphics card:** ${pc("Graphics")}.`);
export const motherboard = gear(`**Motherboard:** ${pc("Motherboard")}.`);
export const memory = gear(`**Memory:** ${pc("Memory")}.`);
export const storage = gear(`**Storage:** ${pc("Storage")}.`);
export const pcCase = gear(`**Case:** ${pc("Case")}.`);
export const cooling = gear(`**Cooling:** ${pc("Cooling")}.\n**Fans:** ${pc("Fans")}.`);
export const psu = gear(`**Power supply:** ${pc("Power supply")}.`);
export const os = gear(`His PC runs **${pc("System")}**.`);

export const site = answer(
  "Christian built this site with **Next.js and React**, and **three.js** draws the 3D desk.",
  bullets(["The furniture and screens are drawn by code", "A Python script sculpts the memoji head", "It copies Christian’s real desk, with real sizes"]),
  "[How the 3D desk was made](/blog/real-desk-3d-portfolio)",
);
export const speed = answer(
  "Christian made the 3D desk load faster on phones. In the second round, measured on a simulated slow phone:",
  bullets(["Download: 4.1 → 2.7 MB", "3D desk live: 16.4 → about 14 seconds", "All freezes together: 10.3 → 8.0 seconds"]),
  "[Read how](/blog/faster-3d-website-on-phones)",
);
export const blog = (posts: { slug: string; title: string }[]) =>
  answer(`Christian’s blog posts:\n${bullets(posts.map((post) => `[${post.title}](/blog/${post.slug})`))}`);

export const greeting = "Hi! Ask me about Christian’s projects, skills, work, desk or hobbies, or how to reach him.";
export const howAreYou = "I’m an automated assistant, so always ready. What would you like to know about Christian?";
export const bot = "I’m an automated assistant on Christian’s site, not Christian himself. I can make mistakes.";
export const help = answer(
  "You can ask me about:",
  bullets([
    "**Work:** projects (or one by name), skills, experience",
    "**Background:** education, awards, recommendations",
    "**Off work:** hobbies, music, desk and PC",
    "**Next step:** hiring, resume, contact",
  ]),
);
export const thanks = "You’re welcome! Ask me anything else about Christian.";
export const bye = "Thanks for visiting! You can always [send Christian a message](#contact).";
/** For a question with no ready answer while the paid AI is switched off. */
export const unknown = answer(
  "I don’t have an answer for that one.",
  "Try asking about Christian’s projects, skills, experience or hobbies, or [send him a message](#contact).",
);
