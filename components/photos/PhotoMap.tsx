"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icons";
import { Sticker } from "@/components/photos/Decor";
import styles from "@/components/photos/PhotoMap.module.css";
import { EMPTY } from "@/components/photos/LazyPhoto";
import { lastStops, ReplayBar, replayView, StopPhoto, TripLine, useReplay, Vehicle } from "@/components/photos/Replay";
import { useFullMap } from "@/components/photos/useFullMap";
import { albums } from "@/lib/data/photos";
import { projectPH } from "@/lib/data/philippinesMap";
import { clampView, CLOSE, DETAIL, fitGroup, groupPins, growthOf, HOME, homeOf, MAP, MAX_ZOOM, middleOf, pinsOf, scaleOf, zoomAt, type Frame, type View } from "@/lib/photoMap";
import { photoUrl } from "@/lib/photoUrl";
import { cn, prefersReducedMotion } from "@/lib/utils";

const pins = pinsOf(albums);
/** The middle of the Philippines. */
const MIDDLE = projectPH(11.8, 122.8);
/** Printed on the map: seas always, countries from far away and islands closer by. */
const NAMES = [
  { name: "West Philippine Sea", lat: 17, lng: 116.6, sea: true },
  { name: "Philippine Sea", lat: 12.4, lng: 128.4, sea: true },
  { name: "Sulu Sea", lat: 8.4, lng: 120.4, sea: true, near: true },
  { name: "Celebes Sea", lat: 3.6, lng: 122.4, sea: true },
  { name: "Philippines", lat: 14.2, lng: 126.8, mine: true },
  { name: "China", lat: 23.6, lng: 109 },
  { name: "Thailand", lat: 16.6, lng: 101.6 },
  { name: "Vietnam", lat: 9.2, lng: 109.8 },
  { name: "Malaysia", lat: 3.2, lng: 113.9 },
  { name: "Indonesia", lat: -1.2, lng: 113.4 },
  { name: "Luzon", lat: 17.2, lng: 121.3, near: true },
  { name: "Palawan", lat: 9.1, lng: 118.1, near: true },
  { name: "Mindanao", lat: 7.6, lng: 124.9, near: true },
].map((one) => ({ ...one, ...projectPH(one.lat, one.lng) }));
/** Drawn on the map like on an old sea chart. The plane is on its way from Manila to Hong Kong. */
const DRAWINGS = [
  { name: "ship", x: -165, y: 20, width: 92 },
  { name: "bangka", x: -120, y: 318, width: 84 },
  { name: "whaleshark", x: 222, y: 12, width: 92 },
  { name: "turtle", x: 118, y: 372, width: 42 },
  { name: "plane", x: 14, y: 22, width: 62, turn: -28 },
];
/** What I left on the map: the middle, the width and the turn, in map points. In the empty seas and lands: never on a pin. */
const THINGS = [
  { name: "wps", x: -42, y: 245, width: 150, turn: -5 },
  { name: "obj-compass", x: -270, y: 130, width: 200, turn: -10 },
  { name: "obj-magnifier", x: -405, y: 335, width: 170, turn: -12 },
  { name: "obj-pencil", x: -150, y: 175, width: 80, turn: 6 },
  { name: "obj-luggage-tag", x: 405, y: 105, width: 170, turn: -7 },
  { name: "obj-shells", x: -65, y: 440, width: 105, turn: 0 },
];
const FLIGHT = "M130 205Q110 60-70-33";
/** A line every five degrees. */
const GRID = [90, 95, 100, 105, 110, 115, 120, 125, 130, 135].map((lng) => `M${projectPH(0, lng).x} ${MAP.top}v${MAP.height}`).join("") + [25, 20, 15, 10, 5, 0].map((lat) => `M${MAP.left} ${projectPH(lat, 0).y}h${MAP.width}`).join("");
const count = (photos: number) => `${photos} ${photos === 1 ? "photo" : "photos"}`;

type Props = { soon: { place: string; lat: number; lng: number }[]; place: string | null; onPlace: (place: string) => void; children: ReactNode };

/** An old paper map to move around in, with my photos and the places I want to see (`soon`). It can also play my trips and fill the screen. `children` hang on its bottom edge. */
export function PhotoMap({ soon, place, onPlace, children }: Props) {
  /** Null is how the map opens. */
  const [own, setOwn] = useState<View | null>(null);
  /** Null until it is measured: the server does not know the screen. */
  const [frame, setFrame] = useState<Frame | null>(null);
  const [closer, setCloser] = useState(false);
  /** On a phone the map is under the photos at the top of the page, so its pictures wait for those. */
  const [late, setLate] = useState(false);
  const replay = useReplay();
  const { stop } = replay;
  const sheet = useRef<HTMLDivElement>(null);
  const { full, toggle } = useFullMap(sheet, replay.playing);
  const map = useRef<HTMLDivElement>(null);
  const gliding = useRef(0);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  /** The wheel scrolls the page, until the map is clicked or fills the screen. */
  const wheel = useRef(false);

  const size = frame ?? HOME;
  /** Also until it is measured: the media query of the picture knows better then. */
  const wide = !frame || frame.width > 700;
  const still = own ? clampView(own, size) : homeOf(size);
  const view = replay.playing ? replayView(replay, still, size) : still;
  // Stopped on the way, the map stays where it is.
  const [travelling, setTravelling] = useState(false);
  if (travelling !== replay.playing) {
    setTravelling(replay.playing);
    if (!replay.playing) setOwn(replayView(replay, still, size));
  }
  const scale = scaleOf(size, view.k);
  const close = view.k >= CLOSE;

  useEffect(() => {
    const box = map.current!;
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => setFrame({ width, height }));
    observer.observe(box);
    // React's own listeners are passive. Two fingers, or a pinch on a trackpad, zoom the map and not the page.
    const onTouch = (event: TouchEvent) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !wheel.current && !full) return;
      event.preventDefault();
      cancelAnimationFrame(gliding.current);
      stop();
      const lines = event.deltaMode ? 33 : 1; // Firefox counts a mouse wheel in lines
      const speed = event.ctrlKey ? 100 : 400;
      change((now, frame) => zoomAt(now, now.k * Math.exp((-event.deltaY * lines) / speed), frame, pointOn(now, frame, event.clientX, event.clientY)));
    };
    box.addEventListener("touchmove", onTouch, { passive: false });
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(gliding.current);
      box.removeEventListener("touchmove", onTouch);
      box.removeEventListener("wheel", onWheel);
    };
  }, [stop, full]);

  useEffect(() => {
    const onLoad = () => setLate(true);
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // Without a list: it always plays with the newest view. The button is at the top of the page.
  useEffect(() => {
    const onPlay = () => {
      map.current!.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "instant" : "smooth" });
      play();
    };
    window.addEventListener("play-trips", onPlay);
    return () => window.removeEventListener("play-trips", onPlay);
  });

  // After the last stop: all of it once more.
  useEffect(() => {
    if (replay.phase === "done") glide(null);
  }, [replay.phase]); // eslint-disable-line react-hooks/exhaustive-deps -- once, from where it ended

  // My trips don't go on behind an open place.
  useEffect(() => {
    if (place) stop();
  }, [place, stop]);

  const change = (to: (now: View, frame: Frame) => View) => {
    const { clientWidth: width, clientHeight: height } = map.current!;
    const frame = { width, height };
    setOwn((now) => to(now ? clampView(now, frame) : homeOf(frame), frame));
  };

  /** A point of the screen, on the map. */
  const pointOn = ({ k, x, y }: View, frame: Frame, clientX: number, clientY: number) => {
    const box = map.current!.getBoundingClientRect();
    return { x: x + (clientX - box.left) / scaleOf(frame, k), y: y + (clientY - box.top) / scaleOf(frame, k) };
  };

  /** Where a point of the map is in the frame, if it is in it. */
  const where = ({ x, y }: { x: number; y: number }) => {
    const [left, top] = [((x - view.x) * scale) / size.width, ((y - view.y) * scale) / size.height];
    return left < 0 || left > 1 || top < 0 || top > 1 ? null : { left: `${left * 100}%`, top: `${top * 100}%` };
  };

  const pictures = late || (frame && wide);
  const groups = frame && !replay.playing ? groupPins(pins, view.k, size) : [];
  const grown = growthOf(groups, view.k, size);

  // The close map is fetched with the first look closer, and then stays.
  if (!closer && view.k > 1.05) setCloser(true);

  /** To null: back to how it opened. */
  const glide = (goal: View | null) => {
    cancelAnimationFrame(gliding.current);
    if (prefersReducedMotion()) return setOwn(goal);
    const to = goal ?? homeOf(size);
    const start = performance.now();
    const step = (time: number) => {
      const t = Math.min(1, Math.max(0, time - start) / 350);
      const part = 1 - (1 - t) ** 3;
      const k = view.k * (to.k / view.k) ** part;
      // The corner moves along with the size of what is shown, so the way there is straight.
      const way = to.k === view.k ? part : (1 / view.k - 1 / k) / (1 / view.k - 1 / to.k);
      setOwn(t === 1 ? goal : clampView({ k, x: view.x + (to.x - view.x) * way, y: view.y + (to.y - view.y) * way }, size));
      if (t < 1) gliding.current = requestAnimationFrame(step);
    };
    gliding.current = requestAnimationFrame(step);
  };
  const zoomBy = (times: number) => {
    const middle = { x: view.x + size.width / scale / 2, y: view.y + size.height / scale / 2 };
    // The middle of what it opens with is sea, so closer from there is the Philippines.
    glide(zoomAt(view, view.k * times, size, own ? middle : MIDDLE, middle));
  };
  const play = () => {
    cancelAnimationFrame(gliding.current);
    replay.start();
  };

  const onPointerDown = ({ pointerId, clientX, clientY, button, isPrimary }: ReactPointerEvent) => {
    stop();
    if (button) return;
    wheel.current = true;
    // A first finger starts over: a pin that went away under a finger may have kept its end to itself.
    if (isPrimary) {
      fingers.current.clear();
      moved.current = false;
    }
    fingers.current.set(pointerId, { x: clientX, y: clientY });
  };
  const onPointerMove = ({ pointerId, clientX, clientY }: ReactPointerEvent) => {
    const all = fingers.current;
    const before = all.get(pointerId);
    if (!before) return;
    // A tap that trembles is still a tap on the pin under it. From here on the map gets the click, not the pin.
    if (!moved.current && Math.hypot(clientX - before.x, clientY - before.y) < 6) return;
    moved.current = true;
    if (!map.current!.hasPointerCapture(pointerId)) map.current!.setPointerCapture(pointerId);
    cancelAnimationFrame(gliding.current);
    const other = [...all].find(([id]) => id !== pointerId)?.[1];
    all.set(pointerId, { x: clientX, y: clientY });
    change((now, frame) => {
      const [from, to] = [pointOn(now, frame, before.x, before.y), pointOn(now, frame, clientX, clientY)];
      if (!other) return clampView({ ...now, x: now.x + from.x - to.x, y: now.y + from.y - to.y }, frame);
      const still = pointOn(now, frame, other.x, other.y);
      const [was, is] = [Math.hypot(from.x - still.x, from.y - still.y), Math.hypot(to.x - still.x, to.y - still.y)];
      const middle = (a: typeof still) => ({ x: (a.x + still.x) / 2, y: (a.y + still.y) / 2 });
      return zoomAt(now, now.k * (is / Math.max(was, 0.01)), frame, middle(from), middle(to));
    });
  };
  const onPointerEnd = ({ pointerId }: ReactPointerEvent) => void fingers.current.delete(pointerId);

  return (
    <div ref={sheet} className={cn(styles.sheet, full && styles.full)}>
      <h2 className="sr-only">Where I’ve been</h2>
      <div
        ref={map}
        role="group"
        aria-label="Map of South East Asia with my photos"
        data-fixed
        className={styles.map}
        data-zoomed={view.k > 1 || undefined}
        data-travelling={replay.playing || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={() => (wheel.current = false)}
      >
        <svg viewBox={frame ? `${view.x} ${view.y} ${size.width / scale} ${size.height / scale}` : `${HOME.left} ${HOME.top} ${HOME.width} ${HOME.height}`} preserveAspectRatio="xMaxYMid slice" aria-hidden>
          {/* In the HTML, and not an <image>: on a wide screen it is the biggest thing at the top, and does not wait for the script. */}
          {wide ? (
            <foreignObject x={MAP.left} y={MAP.top} width={MAP.width} height={MAP.height}>
              <picture>
                <source media="(width <= 700px)" srcSet={EMPTY} />
                <img src="/map-asia.webp" alt="" width={MAP.width} height={MAP.height} draggable={false} className={styles.first} />
              </picture>
            </foreignObject>
          ) : late && <image href="/map-asia.webp" x={MAP.left} y={MAP.top} width={MAP.width} height={MAP.height} preserveAspectRatio="none" />}
          {closer && <image href="/map-philippines.webp" x={DETAIL.left} y={DETAIL.top} width={DETAIL.width} height={DETAIL.height} preserveAspectRatio="none" />}
          <path d={GRID} className={styles.grid} vectorEffect="non-scaling-stroke" />
          <use href="/south-east-asia.svg#map" className={styles.borders} />
          <use href="/philippines.svg#map" className={styles.coast} />
          <path d={FLIGHT} className={styles.flight} vectorEffect="non-scaling-stroke" />
          {late && DRAWINGS.map(({ name, x, y, width, turn }) => (
            <image key={name} href={`/scrapbook/map-${name}.webp`} width={width} height={width} transform={turn ? `translate(${x + width} ${y}) scale(-1 1) rotate(${turn} ${width / 2} ${width / 2})` : `translate(${x} ${y})`} />
          ))}
          {NAMES.map(({ name, x, y, sea, near, mine }) => (!!near === close || (sea && !near)) && (
            <text key={name} x={x} y={y} data-sea={sea} data-mine={mine} className={styles.name} style={{ fontSize: `${(mine ? Math.max(13, size.width / 50) : sea ? Math.max(13, size.width / 85) : Math.max(12, size.width / 75)) / scale}px` }}>
              {(sea ? name.split(" ") : [name]).map((line, i) => <tspan key={line} x={x} dy={i && "1.15em"}>{line}</tspan>)}
            </text>
          ))}
          {/* Folded and carried around for years: a part of the map, so it moves and grows with it. */}
          {pictures && <image href="/map-folds.webp" x={MAP.left} y={MAP.top} width={MAP.width} height={MAP.height} preserveAspectRatio="none" className={styles.folds} />}
          <TripLine {...replay} />
        </svg>
        <Compass />
        {/* In map points, and as large as the map is zoomed. A mouse drags them and not the map; a finger moves the map, or picks one up when it stays. */}
        {frame && pictures && (
          <div className={styles.things} data-scale={scale} data-close={view.k > 5 || undefined} style={{ transform: `translate(${-view.x * scale}px, ${-view.y * scale}px) scale(${scale})` }}
            onPointerDown={(event) => { if (event.pointerType === "mouse") event.stopPropagation(); }}>
            {THINGS.map(({ name, x, y, width, turn }) => <Sticker key={name} name={name} style={{ left: x - width / 2, top: y - width / 2, width, rotate: `${turn}deg` }} />)}
          </div>
        )}
        {frame && pinsOf(soon).map(({ place, x, y }) => {
          const at = where({ x, y });
          return at && <p key={place} className={styles.soon} data-under={parseFloat(at.top) < 9 || undefined} style={at}>{place} <small>Soon here</small></p>;
        })}
        {groups.map((group, i) => {
          const [first] = group;
          const at = where(middleOf(group));
          if (!at) return null;
          const total = group.reduce((sum, pin) => sum + pin.photos.length, 0);
          const alone = group.length === 1;
          return (
            <button
              key={first.place}
              type="button"
              className={styles.pin}
              data-group={!alone || undefined}
              aria-haspopup={alone ? "dialog" : undefined}
              aria-label={alone ? `${first.place}, ${count(total)}` : `Zoom in on ${group.length} places: ${group.map((pin) => pin.place).join(", ")}, ${count(total)}`}
              title={alone ? first.place : undefined}
              style={{ ...at, "--grow": grown[i], rotate: `${(first.place.length % 5) * 2 - 4}deg` } as CSSProperties}
              onClick={() => (alone ? onPlace(first.place) : glide(fitGroup(group, size)))}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(first.photos[0].file, "square")} alt="" width={240} height={240} draggable={false} />
              <span>{total}</span>
            </button>
          );
        })}
        {replay.playing && lastStops(replay).map(({ cover, i, spot }) => {
          const at = where(spot);
          return at && <StopPhoto key={i} cover={cover} i={i} at={at} />;
        })}
        {replay.playing && <Vehicle replay={replay} where={where} />}
        {/* A press on these is not one on the map. */}
        <div className={styles.tools} onPointerDown={(event) => event.stopPropagation()}>
          <ReplayBar replay={replay} onPlay={play} />
          <div className={styles.zoom} onClick={stop}>
            <button type="button" aria-label="Zoom in" aria-disabled={view.k >= MAX_ZOOM} onClick={() => zoomBy(2)}><Icon name="plus" /></button>
            <button type="button" aria-label="Zoom out" aria-disabled={view.k <= 1} onClick={() => zoomBy(0.5)}><Icon name="minus" /></button>
            <button type="button" aria-label="Show the whole map" aria-disabled={!own} onClick={() => glide(null)}><Icon name="shrink" /></button>
            <button type="button" data-full aria-label={full ? "Leave full screen" : "Full screen"} title={full ? "Leave full screen" : "Full screen"} onClick={(event) => {
              event.stopPropagation(); // my trips play on
              event.currentTarget.focus({ preventScroll: true }); // Safari doesn't, and it gets the focus back afterwards
              toggle();
            }}><Icon name={full ? "close" : "expand"} /></button>
          </div>
        </div>
      </div>
      <div className={styles.edge}>{children}</div>
      <p className={styles.credit}><span>Tap a photo to see the rest of that place. <span className={styles.mouse}>Drag the map to move it. Click it once, then scroll to zoom.</span></span> <span>Mountains and seas: Mapzen, USGS, NASA, NOAA</span></p>
    </div>
  );
}

function Compass() {
  return (
    <svg viewBox="-50 -50 100 100" className={styles.compass} aria-hidden>
      <circle r="30" />
      <circle r="26" />
      <path d="M0-40 6-6 40 0 6 6 0 40-6 6-40 0-6-6Z" />
      <path className={styles.half} d="M0-40V0L6-6ZM40 0H0L6 6ZM0 40V0L-6 6ZM-40 0H0L-6-6Z" />
      <text y="-42">N</text>
    </svg>
  );
}
