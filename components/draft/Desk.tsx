"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, lazy, Suspense, useEffect, useId, useRef, useState, type FocusEvent, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { Alexa } from "@/components/draft/Alexa";
import { DeskCamera } from "@/components/draft/DeskCamera";
import { DeskGame, type GameHands } from "@/components/draft/DeskGame";
import { DeskScene } from "@/components/draft/DeskScene";
import { HowTo } from "@/components/draft/HowTo";
import { Invite } from "@/components/draft/Invite";
import type { Waiting } from "@/components/draft/whenAsked";
import { LeBron } from "@/components/draft/LeBron";
import { MoreButton } from "@/components/draft/MoreButton";
import { APPS, CARDS, DRINKS, HEROES, KOFI, LIGHTS, LOOKS, PLAQUES, SCHOOL, STACK, type AppId, type Drink, type Hero, type Look, type Plaque } from "@/components/draft/deskApps";
import styles from "@/components/draft/draft.module.css";
import { MusicApp, pulseLight, SongBar, SongList } from "@/components/draft/SongPlayer";
import { ThingRow } from "@/components/draft/ThingRow";
import { fact, thingIcon } from "@/components/draft/setup/glyphs";
import { isGame } from "@/components/draft/setup/games";
import type { Cooler, Home, Pick, Plan, LoadStep, Thing, View } from "@/components/draft/setup/home";
import { Icon } from "@/components/icons/Icons";
import { useChat } from "@/components/providers/ChatProvider";
import { useMusic } from "@/components/providers/MusicProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useKofiFill } from "@/components/draft/useKofiFill";
import { useFullScreen } from "@/components/draft/useFullScreen";
import { usePlaceholder } from "@/lib/chat/usePlaceholder";
import { CHAT_PLACEHOLDER_QUESTIONS } from "@/lib/data/chatbot";
import { understand } from "@/lib/alexa";
import { deskIcon } from "@/lib/data/skills";
import { profile } from "@/lib/data/profile";
import { passages, type Passage } from "@/lib/data/verses";
import { FAVOURITES_PLAYLIST } from "@/lib/data/tracks";
import { buyAt, shop, SHOWN, STORES } from "@/lib/data/shop";
import { awards, type Award } from "@/lib/data/career";
import { scrollToSection } from "@/lib/utils";

const APP_NAMES = Object.keys(APPS) as AppId[];
const LIGHT_NAMES = Object.keys(LIGHTS) as (keyof typeof LIGHTS)[];
const LOOK_NAMES = Object.keys(LOOKS) as Look[];
const DRINK_NAMES = Object.keys(DRINKS) as Drink[];
const THINGS = Object.keys(CARDS) as Thing[];
/** The parts of loading, and how much of the bar each one is. */
const STEPS: [step: LoadStep, label: string, share: number][] = [["engine", "3D engine", 10], ["pictures", "Wallpapers and me", 30], ["things", "Things on my desk", 50], ["lights", "Lights and shadows", 10]];

function Loading({ step, done, total, name }: { step: LoadStep; done: number; total: number; name: string }) {
  const at = STEPS.findIndex(([one]) => one === step);
  const percent = Math.round(STEPS.slice(0, at).reduce((sum, [, , share]) => sum + share, 0) + STEPS[at][2] * (done / total));
  return (
    <div className={styles.loading}>
      <p aria-hidden>{percent}%</p>
      <div role="progressbar" aria-label="Loading my desk in 3D" aria-valuenow={percent}><span style={{ scale: `${percent / 100} 1` }} /></div>
      <p aria-hidden>{name}</p>
      <ol aria-hidden>
        {STEPS.map(([one, label], index) => (
          <li key={one} data-state={index < at ? "done" : index === at ? "now" : "next"}>{label}<span>{index < at ? "✓" : index === at && total > 1 ? `${done} of ${total}` : ""}</span></li>
        ))}
      </ol>
    </div>
  );
}

/** Fetched when the phone is opened, so the page does not wait for it. */
const PhoneGallery = lazy(() => import("@/components/draft/PhoneGallery").then((file) => ({ default: file.PhoneGallery })));

/** What has a button when there is no 3D to click on. The others are one click further. */
const MAIN: Thing[] = ["me", "pc", "phone", "laptop", "coffee", "desk", "awards", "clawd"];
/** What is in the picture of the whole computer, left to right and top to bottom. */
const ON_COMPUTER: Thing[] = ["wide", "wideArm", "tall", "tallArm", "webcam", "clawd", "pc", "speakers", "keyboard", "mouse", "mousepad", "phone", "gamepad", "clock", "echo", "earbuds", "headphones", "wallet", "coffee", "laptop", "figures", "plant", "lights", "awards", "camera"];
/** These hold several things. In 3D the camera only flies there and each thing gets a button: its card opens when that is pressed. */
const INSIDE: Partial<Record<View, readonly Thing[]>> = {
  awards: ["bible", "mastery", ...PLAQUES.filter((name) => !SCHOOL.includes(name)), "certificates"],
  certificates: PLAQUES.filter((name) => SCHOOL.includes(name)),
  figures: HEROES,
  bedroom: ["fan", "aircon"],
  window: [],
};
const WEARABLE: View[] = ["headphones", "earbuds"];
/** The card has the list of songs while the camera is at one of these. */
const SONG_VIEWS: View[] = [...WEARABLE, "speakers"];
/** These have the whole player on their own screen, or in the card where that is too small. */
const PLAYERS: View[] = ["phone", "tall"];
/** What he does while a thing is open. Anything else leaves him at work with the mouse. */
const DOING: Partial<Record<Thing, Plan>> = { camera: "film", me: "flex", phone: "phone", keyboard: "type" };

/** Said wherever the links are: only some of them earn. */
const EARNS = "I may earn a small commission if you buy through my Shopee or TikTok links.";

/** The picture of a thing on my desk, in lines. */
const Drawing = ({ name }: { name: string }) => <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={thingIcon(name)} /></svg>;
/** The icon of an app, as on the 3D desktop. */
// eslint-disable-next-line @next/next/no-img-element
const AppIcon = ({ name }: { name: string }) => <img src={deskIcon(name)} alt="" width={22} height={22} />;

/** Where to buy it: a bag, which opens a button for each store. */
function Stores({ item }: { item: (typeof shop)[number] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <div className={styles.stores}>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-label={`Buy ${item.name}`} title="Where to buy it">
        <svg viewBox="0 0 24 24" aria-hidden fill="currentColor"><path d="M5.6 8h12.8a1 1 0 011 .9l1 10.9a2 2 0 01-2 2.2H5.6a2 2 0 01-2-2.2l1-10.9a1 1 0 011-.9z" /><path d="M8.5 9V6.5a3.5 3.5 0 017 0V9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8.8 11.5a3.2 3.2 0 006.4 0" fill="none" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      {/* Escape closes only this: it must not reach the desk, which would leave the card. */}
      <dialog ref={dialog} className={styles.shopPopup} aria-label={`Buy ${item.name}`} onKeyDown={(event) => event.stopPropagation()}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div>
          <strong>{item.name}</strong>
          <button type="button" onClick={close} aria-label="Close"><Icon name="close" /></button>
          {SHOWN.map((store) => (
            <a key={store} href={buyAt(store, item)} target="_blank" rel={item.links?.[store] ? "noopener sponsored" : "noopener"} onClick={close}>Buy on {STORES[store].label}</a>
          ))}
          {item.links && <small>{EARNS}</small>}
        </div>
      </dialog>
    </div>
  );
}

/** A line of a card. One like "CPU: ..." gets an icon for its first word, one about something for sale the shops. */
function Line({ line, item }: { line: string; item?: (typeof shop)[number] }) {
  const known = fact(line);
  if (!known && !item) return <li>{line}</li>;
  return (
    <li className={styles.fact}>
      {known && <svg viewBox="0 0 24 24" role="img" aria-label={known.label} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><title>{known.label}</title><path d={known.path} /></svg>}
      <span>{known?.value ?? line}</span>
      {item && <Stores item={item} />}
    </li>
  );
}

/** A card's list. On a phone it waits behind a button, so the picture keeps its room. */
function Fold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" className={styles.fold} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <ul id={id}>{children}</ul>
    </>
  );
}

const SCHOOL_NAME = "Metropolitan Medical Center";
/** My awards under two headings. The school ones are those with a certificate. */
function Awards() {
  const groups: [string, (award: Award) => boolean][] = [["Work", (award) => !award.certificate], ["School", (award) => Boolean(award.certificate)]];
  return groups.map(([heading, among]) => (
    <div key={heading} className={styles.awards}>
      <h3>{heading}</h3>
      <ul>
        {awards.filter(among).map(({ title, from, year, certificate }) => <li key={title}>{title}<small>{certificate && from !== SCHOOL_NAME ? `${from}, ${SCHOOL_NAME}` : from}, {year}</small></li>)}
      </ul>
    </div>
  ));
}

/** Opens Ko-fi in the card, or on a small screen in its own tab. */
function Support({ onOpen }: { onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={styles.choices}>
        <a href={KOFI} target="_blank" rel="noopener" className={styles.support} onClick={(event) => {
          onOpen?.();
          if (!matchMedia("(min-width: 64rem)").matches || event.ctrlKey || event.metaKey) return;
          event.preventDefault();
          setOpen(!open);
        }}><Icon name="heart" />{open ? "Hide Ko-fi" : "Support me on Ko-fi"}</a>
      </div>
      {open && (
        <>
          <iframe src={`${KOFI}/?hidefeed=true&widget=true&embed=true&preview=true`} title="Support me on Ko-fi" height={712} className={styles.kofi} />
          <a href={KOFI} target="_blank" rel="noopener" className={styles.kofiLink}>Open Ko-fi in a new tab</a>
        </>
      )}
    </>
  );
}

/** The first sentence is the title of the card. */
const INTRO = profile.intro.split(/(?<=\.) /);

export function Desk() {
  const { ask, isOpen: chatting } = useChat();
  const { input: askInput, shown } = usePlaceholder(CHAT_PLACEHOLDER_QUESTIONS);
  const { tracks, index, playing, active, time, duration, toggle, step, musicOn, setMusicOn, loud, setLoud } = useMusic();
  const { resolvedTheme, toggleTheme } = useTheme();
  const router = useRouter();
  const home = useRef<Home | null>(null);
  const hands = useRef<GameHands | null>(null);
  const wall = useRef<HTMLElement>(null);
  const refocus = useRef<string | null>(null); // where focus goes if the focused control leaves the page
  const [live, setLive] = useState(false);
  const [still, setStill] = useState(false); // there will be no 3D, only the picture
  const [waiting, setWaiting] = useState<Waiting | null>(null); // for the touch or press that starts the 3D
  const [all, setAll] = useState(false);
  const [loading, setLoading] = useState<{ step: LoadStep; done: number; total: number; name: string } | null>(null); // null until the 3D is on its way
  const [on, setOn] = useState(true);
  const [view, setView] = useState<View>("home");
  const [about, setAbout] = useState(false); // the card of a view that opens with buttons
  const [light, setLight] = useState<keyof typeof LIGHTS>("RGB");
  const [app, setApp] = useState<AppId | null>(null);
  const [curtain, setCurtain] = useState(true);
  const [cooling, setCooling] = useState<Record<Cooler, boolean>>({ fan: true, aircon: true });
  const hushed = useRef(false); // paused so that Alexa can hear the visitor
  const [standing, setStanding] = useState(false);
  const [lidShut, setLidShut] = useState(true);
  const [tip, setTip] = useState("");
  const [look, setLook] = useState<Look>("curious");
  const [stealing, setStealing] = useState(false);
  const [drink, setDrink] = useState<Drink>("mocha");
  const [filled, setFilled] = useState<Drink | null>(null);
  const [passage, setPassage] = useState<Passage | null>(null);
  const lastRead = useRef<Partial<Record<keyof typeof passages, Passage>>>({});
  const track = tracks[index];
  const [lebron, setLebron] = useState(false);
  const ducked = useRef(false); // my music, paused for LeBron
  useEffect(() => {
    if (!lebron || !playing) return; // also a song that starts only after he is up
    ducked.current = true;
    toggle();
  }, [lebron, playing]); // eslint-disable-line react-hooks/exhaustive-deps -- `toggle` changes with the song
  const { full, howTo, explain, understood, enter, leave } = useFullScreen(wall, home, live);
  const [photos, setPhotos] = useState(false); // what the phone shows: my photos, or else its home screen or the music
  const [minimized, setMinimized] = useState(false); // the music plays on with only the small bar; on the phone its home screen shows
  const gallery = view === "phone" && photos;
  const player = musicOn && PLAYERS.includes(view) && !gallery && !minimized; // the whole player is open, so the bar isn't needed
  const glass = useRef<HTMLDivElement>(null);
  useEffect(() => home.current?.player(glass.current)); // it comes and goes with the view
  const song = track && (active || musicOn) ? { ...track, playing, time, duration, next: tracks.slice(index + 1, index + 7).map(({ title }) => title) } : null;

  const fromComputer = useRef<View | null>(null); // the first thing opened there
  const go = (plan: Plan, next: View) => {
    // What was pressed may leave with the old view: Back is there in every other one.
    if (next !== "home" && next !== view && !refocus.current) keepFocus("[data-back]");
    setTip("");
    setStealing(false);
    setAbout(false);
    // What is opened while the whole computer is on show goes back there, and so does what is opened from that.
    if (next === "home" || next === "computer") fromComputer.current = null;
    else if (view === "computer") fromComputer.current = next;
    setView(next);
    home.current?.play(plan, next);
  };
  const power = (next: boolean) => {
    setOn(next);
    home.current?.power(next);
  };
  /** The button on the PC case. Switched off with it, he turns round and frowns at whoever did it. */
  const pressCase = () => {
    power(!on);
    if (on) {
      setApp(null);
      go("sulk", "sulk");
    } else if (view === "sulk") back();
  };
  useEffect(() => {
    if (view !== "sulk") return;
    const held = setTimeout(back, 6000);
    return () => clearTimeout(held);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps -- `back` is new each render, and the hold must not start again
  /** While the visitor is about to switch something off, my boi and I shake our heads. Nothing while it is off. */
  const warns = (isOn: boolean) => isOn ? {
    onPointerEnter: (event: PointerEvent) => { if (event.pointerType === "mouse") home.current?.refuse(true); },
    onPointerDown: (event: PointerEvent) => { if (event.pointerType !== "mouse") home.current?.refuse("once"); },
    onPointerLeave: () => home.current?.refuse(false),
    onFocus: (event: FocusEvent<HTMLElement>) => { if (event.target.matches(":focus-visible")) home.current?.refuse(true); },
    onBlur: () => home.current?.refuse(false),
  } : {};
  const cool = (name: Cooler, next: boolean) => {
    setCooling((now) => ({ ...now, [name]: next }));
    home.current?.cool(name, next);
  };
  // Only for someone whose focus is on a control: a click on the 3D leaves it on the body, and the typing game needs that.
  const keepFocus = (selector: string) => {
    if (document.activeElement !== document.body) refocus.current = selector;
  };
  useEffect(() => {
    const selector = refocus.current;
    refocus.current = null;
    if (!selector || document.activeElement !== document.body) return;
    (wall.current?.querySelector<HTMLElement>(selector) ?? wall.current?.querySelector("h1"))?.focus();
  });
  // One box for every card, so a new one would open where the last was scrolled to.
  const cardBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cardBox.current?.scrollTo(0, 0); // braces: newer Chrome returns a promise, which React would call on the next change
  }, [view, app, stealing, about]);
  const back = () => {
    if (about) {
      keepFocus("[data-about]");
      return setAbout(false);
    }
    // One of several goes back to where they are together, and that to the desk.
    const around = (Object.keys(INSIDE) as View[]).find((name) => INSIDE[name]?.includes(view as Thing));
    if (around && live) {
      keepFocus(`[data-chip="${view}"]`);
      (document.activeElement as HTMLElement | null)?.blur(); // Back stays in this view, and focus belongs on the chip
      return go("mouse", around);
    }
    setApp(null);
    home.current?.show("code");
    if (fromComputer.current) {
      keepFocus(`[data-chip="${fromComputer.current}"]`);
      (document.activeElement as HTMLElement | null)?.blur(); // Back stays in this view, and focus belongs on the chip
      return go("mouse", "computer");
    }
    keepFocus(`[data-thing="${view}"]`);
    go("greet", "home");
  };
  const stopMusic = () => {
    keepFocus(`[data-thing="${view === "home" ? "headphones" : view}"]`);
    setMusicOn(false);
    setLoud(false);
    if (WEARABLE.includes(view) || view === "speakers") back();
  };
  // Stopped here or in the small player: the headset comes off. The AirPods stay in.
  useEffect(() => {
    if (!musicOn && home.current?.wearing() === "headphones") home.current.wear(null);
  }, [musicOn]);
  const playLoud = () => {
    setMinimized(false);
    setLoud(true);
    if (!home.current?.wearing()) home.current?.wear("headphones"); // AirPods stay in
    if (musicOn && !playing) toggle();
    setMusicOn(true);
  };
  const hear = (hearing: boolean) => {
    home.current?.hear(hearing);
    if (hearing ? playing : hushed.current) toggle();
    hushed.current = hearing && playing;
  };
  const obey = (said: string) => {
    const order = understand(said);
    if (!order) return "Sorry, I only know the lights, the fan, the aircon and the music.";
    if ("light" in order) {
      if (!live) return "Sorry, the LED strip only works on the 3D desk.";
      setLight(order.light);
      return `OK, the LED strip is ${order.light === "RGB" ? "a rainbow" : order.light.toLowerCase()} now.`;
    }
    if ("cool" in order) {
      const names = order.cool.map((name) => `the ${name}`).join(" and "), next = order.to === "on";
      const are = order.cool.length > 1 ? "are" : "is";
      if (!live) return `Sorry, ${names} only ${order.cool.length > 1 ? "work" : "works"} on the 3D desk.`;
      home.current?.glance(order.cool[order.cool.length - 1]);
      if (order.cool.every((name) => cooling[name] === next)) return `${names[0].toUpperCase()}${names.slice(1)} ${are} already ${order.to}.`;
      if (!next) home.current?.refuse("once");
      for (const name of order.cool) cool(name, next);
      const hot = !next && (["fan", "aircon"] as const).every((name) => order.cool.includes(name) || !cooling[name]);
      return `OK, ${names} ${are} ${order.to}.${hot ? " It’s getting hot in here." : ""}`;
    }
    if ("room" in order) {
      if (/bedroom|ceiling/i.test(said)) home.current?.glance("bedroom");
      if (order.room === "off" && resolvedTheme === "light") home.current?.refuse("once");
      if ((order.room === "off") !== (resolvedTheme === "dark")) toggleTheme();
      return `OK, the room light is ${order.room}.`;
    }
    hushed.current = false;
    if (order.music === "stop") {
      if (!musicOn) return "Nothing is playing.";
      stopMusic();
      return "OK, I stopped the music.";
    }
    if (order.music === "play" || !musicOn) {
      playLoud();
      return "OK, playing Christian’s favorites on the speakers.";
    }
    step(order.music === "next" ? 1 : -1);
    return `OK, the ${order.music} song.`;
  };
  const showMusic = () => {
    showPhotos(false);
    setMinimized(false);
  };
  const minimize = () => {
    keepFocus("[data-back]");
    setMinimized(true);
  };
  const showPhotos = (next: boolean) => {
    keepFocus("[data-back]"); // the button pressed may leave with what it closes
    setPhotos(next);
  };
  const openApp = (name: AppId | null) => {
    if (name === "NBA2K27") return setLebron(true); // over the page, so the desk stays as it is
    if (!on) power(true);
    if (name === "Wallpaper") home.current?.nextPaper();
    else home.current?.show(name);
    setApp(name);
    go("mouse", "screen");
    if (live && name) setTip(APPS[name].says ?? ""); // for screen readers: the bubble is in the 3D picture
  };
  const lift = () => {
    setStanding(!standing);
    home.current?.stand(!standing);
  };
  const shutLid = (next: boolean) => {
    setLidShut(next);
    home.current?.lid(next);
  };
  const fill = () => {
    setFilled(drink);
    home.current?.fill(drink);
  };
  const listenForDonation = useKofiFill(fill);
  const slide = (next: boolean) => {
    setCurtain(next);
    home.current?.curtain(next);
  };
  const read = (book: keyof typeof passages) => {
    const others = passages[book].filter((one) => one !== lastRead.current[book]);
    const next = others[Math.floor(Math.random() * others.length)];
    lastRead.current[book] = next;
    setPassage(next);
    home.current?.write(book, next);
  };
  const open = (thing: Thing) => {
    setPhotos(false);
    setMinimized(thing === "phone"); // the phone opens at its home screen, also while music plays
    if (thing === "bible" || thing === "mastery") read(thing);
    if (thing === "clawd") {
      const next = LOOK_NAMES[(LOOK_NAMES.indexOf(look) + 1) % LOOK_NAMES.length];
      setLook(next);
      home.current?.dress(next);
    }
    if (thing === "window") {
      slide(view !== "window" || !curtain); // from anywhere else, show what is outside
      if (view === "window") return;
    }
    if ((thing === "fan" || thing === "aircon") && view === thing) return cool(thing, !cooling[thing]);
    if (thing === "headphones" || thing === "earbuds") {
      setApp(null);
      const room = home.current;
      const change = room && room.wearing() !== thing;
      if (change) room.wear(thing);
      setLoud(false);
      if (!change || musicOn) {
        setMusicOn(true);
        return go("greet", thing);
      }
      if (view !== "home") keepFocus(`[data-thing="${view}"]`); // the button pressed leaves with the card
      go("greet", view === "computer" ? view : "home");
      return setTip(`Click my ${thing === "earbuds" ? "AirPods" : "headset"} again to see what’s playing`);
    }
    if (thing === "speakers") {
      playLoud();
      setApp(null);
      return go("greet", thing);
    }
    if (thing === "tall" && !on) power(true); // or there is no player to see on it
    if (thing === "pc" || thing === "keyboard") {
      if (!on) power(true);
      home.current?.show(thing === "pc" ? "My PC" : "code");
    }
    setApp(null);
    go(DOING[thing] ?? "mouse", thing);
  };
  const showComputer = () => {
    setApp(null);
    go("mouse", "computer");
  };
  const steal = () => {
    open("desk");
    setStealing(true);
  };
  const type = () => {
    if (!on) power(true);
    setApp(null);
    home.current?.show("code");
    go("type", "work");
  };

  const follow = (href: string) => leave(() => (href.startsWith("#") ? scrollToSection(href.slice(1)) : router.push(href)));
  const pick = (picked: Pick) => {
    if ("url" in picked) return void window.open(picked.url, "_blank", "noopener");
    if ("music" in picked) return playLoud();
    if ("photos" in picked) return setPhotos(true);
    if ("start" in picked) return hands.current?.start();
    if ("pad" in picked) return hands.current?.pad?.(picked.pad);
    if ("lift" in picked) return lift();
    if ("power" in picked) return pressCase();
    if ("lid" in picked) return shutLid(false);
    if ("app" in picked) return openApp(picked.app);
    if ("link" in picked) return follow(APPS[picked.link].link!.href);
    if ("close" in picked || "screen" in picked) return openApp(null);
    // Its own switch in the picture, from wherever it is seen.
    if ((picked.thing === "fan" || picked.thing === "aircon") && view !== picked.thing) cool(picked.thing, !cooling[picked.thing]);
    open(picked.thing);
  };

  // The flowing RGB gives way to the music. A colour the visitor picked stays.
  const beatCover = live && musicOn && playing && light === "RGB" ? track?.cover : null;
  useEffect(() => {
    home.current?.setLight(LIGHTS[light]);
    if (beatCover) return pulseLight(beatCover, (color) => home.current?.setLight(color));
  }, [live, light, beatCover]);

  useEffect(() => {
    if (view === "home" || chatting || lebron || full) return; // Escape then closes the chat or LeBron only
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return; // it closes the pop-up only
      wall.current?.querySelector<HTMLElement>("[data-back]")?.click(); // Escape is the same as Back
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, chatting, lebron, full]);

  const askAndThink = (question: string) => {
    setApp(null);
    home.current?.show("code");
    go("think", "home");
    ask(question);
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("question") as HTMLInputElement;
    const question = input.value ? input.value.trim() : shown.current; // left empty, it sends the question that is on show
    if (!question) {
      input.focus();
      return;
    }
    askAndThink(question);
    input.value = "";
  };

  const inside = live ? INSIDE[view] : undefined;
  const card: (typeof CARDS)[Thing] | null = inside && !about ? null : view === "coffee" && filled ? { title: "My cup is full!", lines: [`A donation just came in, so here is a fresh ${DRINKS[filled].name}. Thank you, now I can fix one more bug.`, "Still thirsty, lol. Want to pour another one?"] } : view in CARDS ? CARDS[view as Thing] : app && app !== "Wallpaper" ? APPS[app] : null;
  const sold = stealing ? shop : shop.filter(({ thing }) => thing === view);
  const titled = stealing ? null : sold.find(({ line }) => !line); // the title names it, so its shops go beside that
  const lineItem = (line: string) => <Line key={line} line={line} item={sold.find((item) => item.line && line.startsWith(item.line))} />;
  const from = card?.fold?.from ?? card?.lines.length ?? 0; // the lines before it are always open
  const aboutButton = <button type="button" data-about aria-pressed={about} onClick={() => setAbout(!about)}><Drawing name="about" />{view === "awards" ? "Awards" : `About ${CARDS[view as Thing]?.title.replace("My", "my").replace("School", "the school")}`}</button>;
  const liftButton = live && <button type="button" onClick={lift}>{standing ? "Sit Down" : "Stand Up"}</button>;

  return (
    <section ref={wall} id="top" className={styles.wall} data-full={full}>
      {lebron && <LeBron onClose={() => {
        setLebron(false);
        if (ducked.current) toggle();
        ducked.current = false;
      }} />}
      {howTo && <HowTo controls={howTo} onClose={understood} />}
      <div className={styles.stage} data-close={live ? view !== "home" : Boolean(card)}>
        {/* The 3D wall and its still picture show the name. */}
        <h1 tabIndex={-1} className="sr-only">Christian Lugod</h1>
        <DeskScene home={home} night={resolvedTheme === "dark"} listening={musicOn && playing} loud={loud} song={song} onPick={pick} onWait={(what) => {
          setWaiting(what);
          if (!what) keepFocus("h1"); // from the button, which goes
          setStill(Boolean(what && !what.quiet)); // may never be pressed, so the things are buttons until then
        }} onProgress={(step, done, total, name) => setLoading({ step, done, total, name })} onLive={(ready) => {
          setLive(ready);
          setStill(!ready);
          if (!ready) return;
          // Something may have been opened while the 3D was still loading.
          if (app && app !== "Wallpaper") home.current?.show(app);
          home.current?.curtain(curtain);
          for (const name of ["fan", "aircon"] as const) home.current?.cool(name, cooling[name]);
          if (standing) home.current?.stand(true);
          home.current?.lid(lidShut);
          home.current?.dress(look);
          if (filled) home.current?.fill(filled);
          if (view === "headphones" || view === "earbuds") home.current?.wear(view);
          else if (musicOn) home.current?.wear("headphones"); // still playing from before he left the page
          if ((view === "bible" || view === "mastery") && passage) home.current?.write(view, passage);
          if (view !== "home") home.current?.play(WEARABLE.includes(view) ? "greet" : DOING[view as Thing] ?? "mouse", view);
        }} />
        {live && (
          <div className={styles.screenBar} data-steers>
            {full && <button type="button" onClick={(event) => explain(event.detail === 0)} aria-label="How to look around" title="How to look around"><b aria-hidden>?</b></button>}
            {full && <button type="button" onClick={() => { setApp(null); home.current?.show("code"); go("greet", "home"); }}><Icon name="reset" /><b>Reset<span> view</span></b></button>}
            <button type="button" data-full-screen onClick={(event) => (full ? leave() : enter(event.detail === 0))}><Icon name={full ? "shrink" : "expand"} />{full ? <b>Exit<span> full screen</span></b> : <span>Full screen</span>}</button>
          </div>
        )}
        {view !== "home" && <button type="button" onClick={back} data-back data-steers className={styles.back}>Back</button>}
        {live && player && <MusicApp key={view} on={view === "tall" ? "tall" : "phone"} box={glass} onMinimize={minimize} onStop={stopMusic} />}
        {live && gallery && <div key="photos" ref={glass} className={styles.app} data-on="phone" data-small="true"><Suspense><PhoneGallery on="phone" onLeave={() => showPhotos(false)} /></Suspense></div>}
      </div>
      {loading && !live && !still && !waiting && view === "home" && <Loading {...loading} />}
      <div className={styles.over}>
        {/* With the 3D desk the things themselves are the buttons. These are for the keyboard and screen readers. Without 3D everyone sees the main ones. */}
        {waiting && !waiting.quiet && view === "home" && <Invite {...waiting} />}
        <ThingRow still={still} home={view === "home"}>
          {live && <button type="button" data-thing="computer" aria-pressed={view === "computer"} onClick={showComputer}>My Computer</button>}
          <button type="button" data-thing="screen" aria-pressed={view === "screen"} onClick={() => openApp(null)}>{still && <Drawing name="wide" />}My desktop</button>
          {THINGS.filter((name) => !still || all || MAIN.includes(name) || name === view).map((name) => (
            <button key={name} type="button" data-thing={name} aria-pressed={view === name} onClick={() => open(name)}>{still && <Drawing name={name} />}{CARDS[name].title}</button>
          ))}
          {live && <button type="button" data-thing="sulk" {...warns(on)} onClick={pressCase}>{on ? "Press the power button on my PC case (off)" : "Press the power button on my PC case (on)"}</button>}
          {still && <button type="button" aria-expanded={all} onClick={() => setAll(!all)}><Drawing name="more" />{all ? "Show less" : "Show everything"}</button>}
        </ThingRow>
        <p role="status" className="sr-only">{tip}</p>
        <div className={styles.overGrid}>
          {/* In the grid with the question box, so a tall card beside them does not lift them off it. */}
          {view === "screen" && (
            <div className={`${styles.controls} ${styles.apps}`} role="group" aria-label="Apps on my desktop">
              {/* A click on the main monitor opens this desktop, so what it is has a button here. */}
              {(!app || app === "Wallpaper") && <button type="button" onClick={() => open("wide")}><Drawing name="about" />{CARDS.wide.title}</button>}
              {APP_NAMES.filter((name) => live || name !== "Wallpaper").map((name) => (
                <button key={name} type="button" data-app={name} data-on-screen={live && (isGame(app) || musicOn)} aria-pressed={app === name} onClick={() => openApp(name)}><AppIcon name={name} />{name}</button>
              ))}
              {STACK.map(({ name, url }) => (
                <a key={name} href={url} target="_blank" rel="noopener" data-on-screen={live} aria-label={`${name} website`}><AppIcon name={name} />{name} ↗</a>
              ))}
              {live && <button type="button" {...warns(on)} onClick={() => power(!on)}><Drawing name="power" />{on ? "Turn the PC off" : "Turn the PC on"}</button>}
              <MoreButton />
            </div>
          )}
          {view === "computer" && (
            <div className={`${styles.controls} ${styles.apps}`} role="group" aria-label="Things on my computer desk">
              {ON_COMPUTER.map((name) => <button key={name} type="button" data-chip={name} data-wide-only={name === "camera" || undefined} onClick={() => open(name)}><Drawing name={name} />{CARDS[name].title}</button>)}
              <MoreButton />
            </div>
          )}
          {inside && (
            <div key={view} className={`${styles.controls} ${styles.apps}`} role="group" aria-label={CARDS[view as Thing].title}>
              {inside.map((name) => (
                <Fragment key={name}>
                  <button type="button" data-chip={name} onClick={() => open(name)}><Drawing name={name} />{CARDS[name].title}</button>
                  {view === "awards" && name === "mastery" && aboutButton}
                </Fragment>
              ))}
              {view === "window" && <button type="button" onClick={() => slide(!curtain)}><Drawing name="curtain" />{curtain ? "Close curtain" : "Open curtain"}</button>}
              {view === "window" && <button type="button" onClick={() => open("bedroom")}><Drawing name="bedroom" />See my bedroom</button>}
              {view === "bedroom" && <button type="button" {...warns(resolvedTheme === "light")} onClick={toggleTheme}><Drawing name="lights" />{resolvedTheme === "dark" ? "Room lights on" : "Room lights off"}</button>}
              {view !== "awards" && aboutButton}
              <MoreButton />
            </div>
          )}
          {waiting?.quiet && view === "home" && <Invite {...waiting} />}
          {/* On a phone these are out of the picture, so nobody could tap them. */}
          {live && view === "home" && (
            <div className={`${styles.controls} ${styles.nearby}`}>
              <button type="button" aria-label="My Computer" onClick={showComputer}><Drawing name="computer" />Computer</button>
              <button type="button" data-thing="awards" aria-label="My Shelf" onClick={() => open("awards")}><Drawing name="awards" />Shelf</button>
              <button type="button" data-thing="window" aria-label="My Window" onClick={() => open("window")}><Drawing name="window" />Window</button>
              <button type="button" onClick={lift}><Drawing name={standing ? "sit" : "stand"} />{standing ? "Sit Down" : "Stand Up"}</button>
              <MoreButton />
            </div>
          )}
          {view === "home" && !card && (
            <div className={styles.intro}>
              <h2>{INTRO.slice(0, 1)}</h2>
              <p>{INTRO.slice(1).join(" ")}</p>
              <div className={styles.actions}>
                <a href="#projects" className={`btn ${styles.sunButton}`}><span className={styles.wide}>See my work</span><span className={styles.narrow}>My Work</span></a>
                <a href={profile.resumeUrl} target="_blank" rel="noopener" className={`btn ${styles.softButton}`}>Résumé</a>
                <button type="button" onClick={steal} className={`btn ${styles.softButton}`}>Steal my Setup</button>
              </div>
            </div>
          )}
          <div className={styles.cardSlot} data-right={live && view === "window"} aria-live="polite">
            {card && (
              <div ref={cardBox} className={styles.card} data-view={view} data-photos={view === "phone" && !player && live} data-on-screen={live && view === "screen"}>
                <button type="button" onClick={() => {
                  if (view !== "screen") return back();
                  keepFocus(`[data-app="${app}"]`);
                  openApp(null);
                }} aria-label="Close" className={styles.cardClose}><Icon name="close" /></button>
                <div className={styles.cardTop}><h2>{stealing ? "Steal my Setup" : card.title}</h2>{titled && <Stores item={titled} />}{view === "pc" && live && !stealing && <button type="button" {...warns(on)} onClick={() => power(!on)} className={styles.cardPower} aria-label={on ? "Turn the PC off" : "Turn the PC on"} title={on ? "Turn the PC off" : "Turn the PC on"} data-off={!on}><svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 3v9M7 6.3a8 8 0 1 0 10 0" /></svg></button>}</div>
                <>
                    {player ? <MusicApp on="card" live={live} onMinimize={minimize} onStop={stopMusic} /> : musicOn && SONG_VIEWS.includes(view) && <SongList />}
                    {gallery && !live && <div className={styles.app} data-on="card"><Suspense><PhoneGallery on="card" onLeave={() => showPhotos(false)} /></Suspense></div>}
                    {!musicOn && FAVOURITES_PLAYLIST && PLAYERS.includes(view) && <div className={styles.choices}><button type="button" onClick={() => { showPhotos(false); playLoud(); }}>Play my favorites</button></div>}
                    {view === "phone" && !gallery && <div className={styles.choices}><button type="button" onClick={() => showPhotos(true)}>Show my photos</button></div>}
                    {view === "phone" && musicOn && !player && <div className={styles.choices}><button type="button" onClick={showMusic}>Show the music</button></div>}
                    {view === "echo" && (
                      <Alexa onOrder={obey} onHear={hear} warns={(words) => warns(words.startsWith("Turn off"))} examples={[
                        resolvedTheme === "dark" ? "Turn on the bedroom light" : "Turn off the bedroom light", ...(live ? [`Turn ${cooling.fan ? "off" : "on"} the fan`, `Turn ${cooling.aircon ? "off" : "on"} the aircon`, "Set lights to red"] : []), musicOn ? "Stop the music" : "Play music",
                      ]} />
                    )}
                    {(view === "bible" || view === "mastery") && passage && (
                      <>
                        <figure key={passage.text} className={styles.passage}>
                          <blockquote>“{passage.text}”</blockquote>
                          <figcaption><cite>{passage.source}</cite>{passage.theme && <span>{passage.theme}</span>}</figcaption>
                          {passage.note && <p>{passage.note}</p>}
                        </figure>
                        <div className={styles.choices}><button type="button" onClick={() => read(view)}>{view === "bible" ? "Another verse" : "Another quote"}</button></div>
                      </>
                    )}
                    {view === "clawd" && !stealing && <p><strong>{LOOKS[look].name}.</strong> {LOOKS[look].words}</p>}
                    {stealing && <p>Everything on my desk that you can buy, in one list.</p>}
                    {!live && view === "screen" && app && APPS[app].says && <p>My boi says: “{APPS[app].says}”</p>}
                    {view === "screen" && isGame(app) && <DeskGame key={app} name={app} home={home} live={live} hands={hands} />}
                    {!stealing && (view === "camera" || (view === "screen" && app === "Camera" && on)) && <DeskCamera key={view} home={home} live={live} />}
                    {!stealing && view === "awards" && <Awards />}
                    {!stealing && view !== "awards" && from > 0 && <ul>{card.lines.slice(0, from).map(lineItem)}</ul>}
                    {!stealing && card.fold && <Fold key={card.title} label={card.fold.label}>{card.lines.slice(from).map(lineItem)}</Fold>}
                    {!stealing && card.note && <p className="text-sm opacity-80">{card.note}</p>}
                    {((view === "awards" && !live) || PLAQUES.includes(view as Plaque)) && (
                      <div className={styles.choices}>
                        <button type="button" onClick={() => open(PLAQUES[(PLAQUES.indexOf(view as Plaque) + 1) % PLAQUES.length])}>{view === "awards" ? "See them up close" : "Next award"}</button>
                      </div>
                    )}
                    {view === "certificates" && !live && (
                      <div className={styles.choices} role="group" aria-label="See one certificate">
                        {SCHOOL.map((name) => <button key={name} type="button" onClick={() => open(name as Plaque)}>{CARDS[name as Plaque].title}</button>)}
                      </div>
                    )}
                    {((view === "figures" && !live) || HEROES.includes(view as Hero)) && (
                      <div className={styles.choices}>
                        <button type="button" onClick={() => open(HEROES[(HEROES.indexOf(view as Hero) + 1) % HEROES.length])}>{view === "figures" ? "Meet my top 5" : "Next hero"}</button>
                      </div>
                    )}
                    {live && (view === "lights" || view === "pc") && (
                      <div className={styles.choices} role="group" aria-label="Color of the light strip and the PC fans">
                        {LIGHT_NAMES.map((name) => (
                          <button key={name} type="button" aria-pressed={light === name} onClick={() => setLight(name)}>
                            <span aria-hidden className={styles.swatch} style={LIGHTS[name] ? { background: LIGHTS[name] } : undefined} />{name}
                          </button>
                        ))}
                      </div>
                    )}
                    {view === "clawd" && (
                      <div className={styles.choices}>
                        <button type="button" onClick={() => open("clawd")}>New look</button>
                        {live && <button type="button" onClick={() => home.current?.hop()}>Go somewhere else</button>}
                      </div>
                    )}
                    {view === "coffee" && !stealing && (
                      <div className={styles.choices} role="group" aria-label="What to fill my cup with">
                        {DRINK_NAMES.map((name) => (
                          <button key={name} type="button" aria-pressed={drink === name} onClick={() => setDrink(name)}>
                            <span aria-hidden className={styles.swatch} style={{ background: `linear-gradient(${DRINKS[name].high}, ${DRINKS[name].low})` }} />{DRINKS[name].name}
                          </button>
                        ))}
                      </div>
                    )}
                    {view === "coffee" && <Support key="coffee" onOpen={listenForDonation} />}
                    {view === "laptop" && <Support key="laptop" />}
                    {live && (
                      <div className={styles.choices}>
                        {WEARABLE.includes(view) && (
                          <>
                            {song && <button type="button" onClick={() => open("tall")}>See it on my monitor</button>}
                            {song && <button type="button" onClick={() => { open("phone"); setMinimized(false); }}>See it on my phone</button>}
                            <button type="button" onClick={() => { setMusicOn(false); home.current?.wear(null); back(); }}>Put it back</button>
                          </>
                        )}
                        {view === "me" && <button type="button" onClick={() => home.current?.play("flex", "me")}>Flex again</button>}
                        {/* On a phone the headset is out of the picture. */}
                        {view === "me" && <button type="button" onClick={() => open("headphones")}>Put on my headset</button>}
                        {view === "coffee" && <button type="button" onClick={() => home.current?.play("drink", "me")}>Take a sip</button>}
                        {view === "echo" && <button type="button" onClick={() => open("bedroom")}>See my bedroom</button>}
                        {(["fan", "aircon"] as const).filter((name) => view === name || (view === "clock" && name === "aircon")).map((name) => (
                          <button key={name} type="button" {...warns(cooling[name])} onClick={() => cool(name, !cooling[name])}>{`Turn the ${name} ${cooling[name] ? "off" : "on"}`}</button>
                        ))}
                        {view === "desk" && liftButton}
                        {view === "laptop" && <button type="button" onClick={() => shutLid(!lidShut)}>{lidShut ? "Open the lid" : "Close the lid"}</button>}
                        {view === "lights" && <button type="button" {...warns(resolvedTheme === "light")} onClick={toggleTheme}>{resolvedTheme === "dark" ? "Room lights on" : "Room lights off"}</button>}
                      </div>
                    )}
                    {stealing && (
                      <ul className={styles.buy} aria-label="Where to buy it">
                        {sold.map((item) => (
                          <li key={item.name}>
                            <Drawing name={item.icon ?? item.line ?? item.thing} />
                            <span>{item.name}</span>
                            <Stores item={item} />
                          </li>
                        ))}
                      </ul>
                    )}
                    {view === "desk" && !stealing && <div className={styles.choices}><button type="button" onClick={steal}>Steal my Setup</button></div>}
                    {card.link && !(live && isGame(app)) && <Link href={card.link.href} className={`btn ${styles.cardLink}`} onClick={(event) => {
                      if (!full || event.ctrlKey || event.metaKey || event.shiftKey) return;
                      event.preventDefault();
                      follow(card.link!.href);
                    }}>{card.link.label}</Link>}
                </>
              </div>
            )}
          </div>
          <div className={styles.ask}>
            {live && view === "home" && (!full || tip) && <p className={styles.hint} data-tip={Boolean(tip)}>{tip || "Click anything on my desk"}</p>}
            {musicOn && !player && <SongBar onOpen={() => {
              if (minimized && PLAYERS.includes(view)) return showMusic(); // back where it was minimized
              if (!loud) return open(home.current?.wearing() ?? "headphones");
              setApp(null); // not open("speakers"), which starts a paused song
              go("greet", "speakers");
            }} onStop={stopMusic} />}
            <form onSubmit={handleSubmit} className="relative">
              <label htmlFor="hero-question" className="sr-only">Ask the AI assistant about Christian</label>
              <input ref={askInput} id="hero-question" name="question" autoComplete="off" maxLength={500} placeholder="Ask my AI about me…" onInput={(event) => {
                if (view !== "work") type();
                home.current?.ask(event.currentTarget.value);
              }} />
              <kbd aria-hidden className={styles.enter}>Enter ↵</kbd>
              <button type="submit" aria-label="Ask"><Icon name="sparkles" /><Icon name="send" /></button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
