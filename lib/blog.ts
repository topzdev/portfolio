// Server only: reads the post files when the site is built.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WORK_NOTE } from "./data/projects";

export type Post = {
  slug: string;
  title: string;
  /** One sentence for search results and shared links. Without it they repeat the title. */
  description?: string;
  /** The day it was published, as 2027-01-31. */
  date?: string;
  /** What the cover shows, in words. The picture is public/blog/<slug>.jpg, 1200 x 630. */
  cover: string;
  /** YouTube IDs of a video about the post, shown in place of the cover: wide for computers, tall for phones. */
  video?: { wide: string; tall: string };
};

export const posts: Post[] = [
  { slug: "one-minute-portfolio-video", title: "How I made a one-minute video of my portfolio", date: "2027-01-01", description: "A one-minute video of my portfolio: the storyboards, the frames drawn by a script, the music made in code and what went wrong.", cover: "My memoji beside my 3D desk, with my name in colour on the wall", video: { wide: "0Fx104lAojQ", tall: "KvN1VUPyt3M" } },
  { slug: "pagespeed-100-with-a-3d-desk", title: "100 on PageSpeed, with a 3D desk on the page", date: "2026-12-30", description: "How my home page scores 100 on PageSpeed with a 3D desk in it, and why my photo page does not quite.", cover: "A PageSpeed score of 100 for the home page on mobile and desktop, 30 December 2026, next to my memoji typing at the 3D desk" },
  { slug: "how-we-made-the-me-page", title: "How we made my Me page: a map, a scrapbook and too many stickers", date: "2026-12-30", description: "From one mock-up and a photo booth print to a map and scrapbook of my trips, with photos from Instagram and stickers painted by Codex.", cover: "Stickers from my Me page: an action camera, iced coffee, a laptop, a pickup truck, a gamepad, a 3D printer and a Cebu Pacific plane" },
  { slug: "how-i-made-my-2027-portfolio", title: "My portfolio grew up, and apparently so did I", date: "2026-12-28", description: "From a memoji behind a laptop to a 3D me at my desk: the 2027 revamp and everything that went wrong.", cover: "Seen from behind, my memoji types at the 3D desk, with code on both monitors" },
  { slug: "real-desk-3d-portfolio", title: "How I turned my real desk into a 3D portfolio", date: "2026-12-27", description: "What the 3D desk on my home page is made of, and what you can do with it.", cover: "My memoji at my 3D desk at night, with two monitors, the PC and my name on the wall" },
  { slug: "faster-3d-website-on-phones", title: "Making a heavy 3D website load faster on phones", date: "2026-12-27", description: "What I changed to load the 3D desk faster on phones, with before and after numbers.", cover: "A phone on the 3D desk, showing a page that is still loading" },
  { slug: "building-with-ai-coding-tools", title: "How I build with AI coding tools", date: "2026-12-27", description: "Where AI shows up in the way this site is built, and how the work is checked.", cover: "My memoji typing at the 3D desk, with code and a list of checks on the wide monitor" },
  { slug: "my-desk-setup", title: "My desk setup", date: "2026-12-27", description: "The desk, screens, gear and PC parts I use.", cover: "The 3D copy of my desk at night, seen from above: two monitors, keyboard, mouse, phone, gamepad and PC" },
  { slug: "freelance-to-full-time", title: "From freelance to full-time developer", date: "2026-12-27", description: "My path from freelance front-end work to full-stack developer at WebDev200.", cover: "Three glass work awards and three school certificates beside my 3D desk" },
];

/** A post's text. Empty means it has not been written yet. */
export function readPost(slug: string): string {
  // trim() also drops the byte-order mark some Windows editors add.
  return readFileSync(join(process.cwd(), "content/blog", `${slug}.md`), "utf8").replace(/\r\n?/g, "\n").trim();
}

export const coverOf = (slug: string) => `/blog/${slug}.jpg`;

/** Minutes it takes to read, at 220 words a minute. */
export const minutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 220));

export type Block = { heading?: boolean; image?: string; note?: boolean; small?: boolean; stats?: { value: string; label: string }[]; text: string };

/**
 * Splits out "# Heading" and "![what it shows](/picture.svg)" lines (personal photos: a picture on my Cloudinary, never in public/), notes ("> text"), big numbers ("= 60 fps | On a phone") and the line under the work projects ("{work-note}").
 * The rest are blocks of text.
 */
export function splitBlocks(text: string): Block[] {
  return text
    .split(/^(#{1,6}[ \t]+.*|!\[[^\]]*\]\((?:\/|https:\/\/res\.cloudinary\.com\/topzdev\/)[^)\s]*\)|>.*(?:\n>.*)*|=[ \t].*(?:\n=[ \t].*)*|\{work-note\})$/m)
    .map((part): Block => {
      const picture = /^!\[([^\]]*)\]\(((?:\/|https:\/\/res\.cloudinary\.com\/topzdev\/)[^)\s]*)\)$/.exec(part);
      if (picture) return { image: picture[2], text: picture[1] };
      if (part === "{work-note}") return { small: true, text: WORK_NOTE };
      if (/^>/.test(part)) return { note: true, text: part.replace(/^>[ \t]?/gm, "").trim() };
      if (/^=[ \t]/.test(part)) {
        const stats = part.split("\n").map((line) => {
          const [value, ...label] = line.slice(1).split("|");
          return { value: value.trim(), label: label.join("|").trim() };
        });
        return { stats, text: "" };
      }
      const heading = /^#{1,6}[ \t]+/.exec(part);
      return { heading: Boolean(heading), text: part.slice(heading?.[0].length ?? 0).trim() };
    })
    .filter((part) => part.text || part.image || part.stats);
}
