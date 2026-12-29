import { lifts } from "@/lib/data/lifts";
import type { GameId } from "@/components/draft/setup/games";
import type { Thing } from "@/components/draft/setup/home";
import { awards } from "@/lib/data/career";
import { KOFI } from "@/lib/data/kofi";
import { pcSpecs } from "@/lib/data/pc";
import { profile } from "@/lib/data/profile";
import { WORK_NOTE, workProjects } from "@/lib/data/projects";

export type AppId = "Projects" | "About" | GameId | "My PC" | "Wallpaper" | "Camera" | "T3 Code" | "Claude" | "ChatGPT" | "Grok Bot" | "Cursor" | "Blender" | "NBA2K27";
type Card = { title: string; lines: string[]; /** Small print under the lines. */ note?: string; link?: { href: string; label: string }; /** My boi drops by and says this. */ says?: string; /** On a phone the lines from `from` on wait behind a button called `label`. */ fold?: { label: string; from: number } };

/** What each app on the ultrawide shows. The page shows the same words as normal text. */
export const APPS: Record<AppId, Card> = {
  Projects: { title: "Projects", lines: [...workProjects.map(({ title, kind }) => `${title}: ${kind.toLowerCase()}`)], note: WORK_NOTE, link: { href: "#projects", label: "See my work" } },
  About: { title: "About me", lines: [profile.intro], link: { href: "#about", label: "Read more about me" } },
  "Pack my bag": { title: "Pack my bag", lines: ["Catch my things and leave the bugs behind. You have 20 seconds."] },
  "Typing game": { title: "Keyboard typing game", lines: ["Type the lines as fast as you can. You have 30 seconds."] },
  "Fast hands": { title: "Fast hands", lines: ["Hit the yellow square as many times as you can in 15 seconds. Click, tap, or use keys 1 to 9."] },
  "My PC": { title: "My PC", lines: pcSpecs.map(({ label, value }) => `${label}: ${value}`), fold: { label: "Parts", from: 0 } },
  Wallpaper: { title: "Wallpaper", lines: ["Click again for the next one."] },
  Camera: { title: "Camera", lines: [] },
  "T3 Code": { title: "T3 Code", lines: ["A pretend version, just for fun. Not the real app."] },
  Claude: { title: "Claude", lines: ["A pretend version, just for fun. Not the real app."], says: "It's mee.." },
  ChatGPT: { title: "ChatGPT", lines: ["A pretend version, just for fun. Not the real app."], says: "Boo..." },
  "Grok Bot": { title: "Grok Bot", lines: ["A pretend version, just for fun. Not the real app."], says: "Boo..." },
  Cursor: { title: "Cursor", lines: ["Where I write my code. A pretend version, just for fun."] },
  Blender: { title: "Blender", lines: ["Looks very serious. A pretend version, just for fun."] },
  NBA2K27: { title: "NBA2K27", lines: ["You are my sunshine."] },
};

/** The best known tools he builds with, down the right side of the ultrawide. All of them are in lib/data/skills.ts. */
export const STACK = [
  { name: "React", url: "https://react.dev" },
  { name: "Next.js", url: "https://nextjs.org" },
  { name: "TypeScript", url: "https://www.typescriptlang.org" },
  { name: "Tailwind CSS", url: "https://tailwindcss.com" },
  { name: "Vue", url: "https://vuejs.org" },
  { name: "Laravel", url: "https://laravel.com" },
  { name: "Node.js", url: "https://nodejs.org" },
];

export { KOFI };
/** What a visitor can fill my cup with: the color at the bottom, at the top, and of the foam. */
export const DRINKS = {
  mocha: { name: "Cafe Mocha", low: "#55321e", high: "#86603f", foam: "#a87850" },
  latte: { name: "Latte", low: "#efe0c8", high: "#a8743f", foam: "#e2c6a0" },
  matcha: { name: "Matcha", low: "#f0eedb", high: "#6f9a3a", foam: "#a9c676" },
  boba: { name: "Milk tea boba", low: "#b98a62", high: "#cda47c", foam: "#e3c6a4" },
} as const;
export type Drink = keyof typeof DRINKS;

/** Milliseconds for one beat, for all that moves with the music.
   shortcut: YouTube gives no sound to measure, so this is a steady beat and not the song's own. Needs a tempo per song to do better. */
export const BEAT = 60_000 / 90;

/** What the light strip and the PC fans can shine in. RGB lets all colours flow. */
export const LIGHTS = { RGB: null, Orange: "#ff6a10", Red: "#ff1420", Pink: "#ff2f8e", Purple: "#8a2cff", Blue: "#1450ff", Cyan: "#10d8ff", Green: "#14ff70", White: "#fff2e0" } as const;

/** The glass awards on the shelf, then the school certificates stacked behind them. */
export const PLAQUES = ["innovation", "service", "excellence", "capstone", "techvoc", "academic"] as const;
export type Plaque = (typeof PLAQUES)[number];
/** The certificates among them. Their stack opens to show them side by side, then one at a time. */
export const SCHOOL: readonly string[] = ["capstone", "techvoc", "academic"] satisfies Plaque[];
/** From his first favorite to his last. */
export const HEROES = ["daredevil", "moonknight", "ironman", "loki", "mystery"] as const;
export type Hero = (typeof HEROES)[number];

/** What my boi can wear, and who he is then. A click gives him the next one. */
export const LOOKS = {
  curious: { name: "The curious one", words: "Asks why. Then asks again." },
  wizard: { name: "The wizard", words: "Turns coffee into code. Mostly." },
  cool: { name: "The cool one", words: "Never runs. Only deploys." },
  dj: { name: "The DJ", words: "Plays my playlist louder than I do." },
  builder: { name: "The builder", words: "Fixes one bug, finds two." },
  boss: { name: "The boss", words: "Approves his own pull requests." },
  party: { name: "The party one", words: "Celebrates every green test." },
  sleepy: { name: "The sleepy one", words: "Sleeps eight hours, for both of us." },
  reader: { name: "The reader", words: "Reads the docs, so I don't have to." },
} as const;
export type Look = keyof typeof LOOKS;

/** What opens next to each thing on the desk. */
export const CARDS: Record<Thing, Card> = {
  me: { title: "Looks buff right...", lines: ["Here's my gym PR:", ...lifts.map(({ name, lbs }) => `${name}: ${lbs} lbs`)], fold: { label: "Gym PRs", from: 1 } },
  pc: APPS["My PC"],
  // Figures from Apple's page about this model: support.apple.com/en-us/111828
  phone: {
    title: "iPhone 15 Pro Max",
    lines: ["Need to upgrade, lol", "Display: 6.7-inch OLED, 2796 by 1290", "Chip: A17 Pro", "Main camera: 48 MP", "Telephoto camera: 5x optical zoom", "Connector: USB-C"],
    fold: { label: "Specs", from: 1 },
  },
  desk: { title: "Flexispot Standing Desk E7", lines: ["With a custom wooden table top: acacia, 2 inches thick."] },
  // The laptop on the stand is not a real one.
  laptop: { title: "MacBook Pro M5 Pro, 14-inch", lines: ["On my wish list. Not mine yet.", "Chip in for it, or promote me please, lol"] },
  coffee: { title: "Buy me a coffee", lines: ["Can you help me fill it up? My favorite is Cafe Mocha, from Bo's or Starbucks.", "Pick a drink, chip in on Ko-fi, and watch my cup fill up."] },
  keyboard: { title: "Keychron K6", lines: ["Where the code comes from."] },
  mouse: { title: "Logitech G Pro X Superlight", lines: ["For work, and for games after work."] },
  mousepad: { title: "Alpha Unltd Gaming Mousepad", lines: ["Big enough for my keyboard, my mouse and my coffee breaks."] },
  // Figures from its manual: onlinemanual.insta360.com/acepro2/en-us/specs
  camera: { title: "Insta360 Ace Pro 2", lines: ["On a tripod, ready to film my desk.", "Video: up to 8K, 30 fps", "Sensor: 1/1.3 inch", "Flip screen: 2.5 inch"], fold: { label: "Specs", from: 1 } },
  webcam: { title: "Logitech C270 HD Webcam", lines: ["For meetings. Yes, I am dressed.", "Video: 720p, 30 fps"], fold: { label: "Specs", from: 1 } },
  gamepad: { title: "8BitDo Ultimate 2", lines: ["For when the work is done.", "There are three games to play on the big screen."] },
  clawd: { title: "My boi", lines: ["Click him for a new look.", "He is my fan version of Clawd, the mascot of Claude by Anthropic."] },
  awards: { title: "My awards", lines: awards.map(({ title, from, year }) => `${title}, ${from}, ${year}`), link: { href: "#about", label: "Read more about me" } },
  innovation: { title: "Tech-Driven Innovation Award", lines: ["From WebDev200", "20 December 2024"] },
  service: { title: "5 Years of Dedicated Service", lines: ["From WebDev200, in appreciation", "28 February 2026"] },
  excellence: { title: "Technology & Automation Excellence Award", lines: ["From WebDev200", "17 January 2026"] },
  certificates: { title: "School certificates", lines: ["From Metropolitan Medical Center", "Recreated for display, without signatures or the school seal."] },
  capstone: { title: "Best Capstone Project", lines: ["From Metropolitan Medical Center, S.Y. 2017-2018", "Recreated for display, without signatures or the school seal."] },
  techvoc: { title: "Best in Technical-Vocational", lines: ["From Metropolitan Medical Center, S.Y. 2017-2018", "Recreated for display, without signatures or the school seal."] },
  academic: { title: "Academic Excellence Award with Honors", lines: ["From Metropolitan Medical Center, S.Y. 2017-2018", "Recreated for display, without signatures or the school seal."] },
  bible: { title: "My Bible", lines: [] },
  mastery: { title: "Mastery", lines: [] },
  wide: { title: "ASUS VG34VQL3A", lines: ["My main monitor, 34 inches."] },
  tall: { title: "Samsung LS24F32xG", lines: ["My second monitor, about 24 inches.", "Turned upright, so more fits on it."] },
  wideArm: { title: "NB Ergonomic G60-G F5", lines: ["The monitor arm of my ASUS VG34VQL3A."] },
  tallArm: { title: "NB North Bayou H100", lines: ["The monitor arm of my Samsung LS24F32xG."] },
  speakers: { title: "Edifier MR3", lines: ["One on each side of my screens.", "Click them and my favorites play out loud."] },
  headphones: { title: "HyperX Cloud III S", lines: ["On my ears for work, games and music."] },
  earbuds: { title: "AirPods Pro 3", lines: ["White buds, in a black case with a clip."] },
  wallet: { title: "ESR Geo Magnetic Wallet Stand", lines: ["Holds my cards, and holds up my phone."] },
  figures: { title: "My desk heroes", lines: ["They guard the PC. Click one to meet him."] },
  daredevil: { title: "1. Daredevil", lines: ["My favorite. Matt Murdock: a lawyer by day, the guardian of Hell’s Kitchen by night.", "He is blind, and still finds the bug before I do."] },
  moonknight: { title: "2. Moon Knight", lines: ["Marc Spector, the fist of the moon god Khonshu.", "Works at night, all in white. I also work at night, all in black."] },
  ironman: { title: "3. Iron Man", lines: ["Tony Stark: builds his own suits, and talks to his own AI.", "I started with the AI. The suit is still in the backlog."] },
  loki: { title: "4. Loki", lines: ["The god of mischief, from Asgard.", "The reason it worked on my machine."] },
  mystery: { title: "5. ??", lines: ["Not Doom, lol.", "The green cloak and the metal mask are a coincidence."] },
  plant: { title: "My plant", lines: ["The only thing on this desk that grows without code."] },
  clock: { title: "Lasco WiFi IR Pro Max", lines: ["Remote control with an LCD screen, for my aircon."] },
  echo: { title: "Amazon Echo Dot", lines: ["5th generation.", "Ask for the lights, my fan, my aircon or my music."] },
  lights: { title: "Govee RGBIC strip light", lines: ["Runs along my main monitor's arm and behind the screen, in step with my PC fans.", "Pick a color:"] },
  chair: { title: "Sihoo M57", lines: ["Ergonomic chair, for the long coding days.", "Mesh seat and back", "The headrest, the lumbar support and the armrests all adjust", "Holds up to 150 kg. Good, because I lift."], fold: { label: "Features", from: 1 } },
  bedroom: { title: "My bedroom", lines: ["What is behind you while you look at my desk.", "The commute is about four steps."] },
  // The size is from its page: mi.com/global/product/xiaomi-smart-standing-fan-2-pro/specs
  fan: { title: "Xiaomi Smart Standing Fan 2 Pro", lines: ["Click it to turn it on or off.", "Please don’t. It gets hot in here."] },
  aircon: { title: "My aircon", lines: ["Click it to turn it on or off.", "Its remote is on my desk."] },
  window: { title: "My window", lines: ["Right next to my desk, with a small balcony."] },
};
