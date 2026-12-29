"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icons";
import { LazyPhoto } from "@/components/photos/LazyPhoto";
import styles from "@/components/photos/PhotoMap.module.css";
import { PhotoViewer } from "@/components/photos/PhotoViewer";
import { albums } from "@/lib/data/photos";
import { clampView, fitGroup, groupPins, MAP, MAX_ZOOM, pinsOf, WHOLE, zoomAt, type View } from "@/lib/photoMap";
import { photoUrl } from "@/lib/photoUrl";
import { endHold, prefersReducedMotion } from "@/lib/utils";

const { width: W, height: H } = MAP;
const pins = pinsOf(albums);
const count = (photos: number) => `${photos} ${photos === 1 ? "photo" : "photos"}`;

/** A map with my photos and the places I want to see (`soon`), the list of places with `children` under it, and the photos of the chosen place. */
export function PhotoMap({ soon, children }: { soon: { place: string; lat: number; lng: number }[]; children: ReactNode }) {
  const [view, setView] = useState(WHOLE);
  const [width, setWidth] = useState(340);
  const [place, setPlace] = useState(albums[0].place);
  const [open, setOpen] = useState<number | null>(null);
  const map = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const frame = useRef(0);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);

  const photos = useMemo(() => albums.find((album) => album.place === place)!.photos.map((photo) => ({ ...photo, place })), [place]);

  useEffect(() => {
    const box = map.current!;
    const observer = new ResizeObserver(([{ contentRect }]) => setWidth(contentRect.width));
    observer.observe(box);
    // React's own listeners are passive. Two fingers, or a pinch on a trackpad, zoom the map and not the page.
    const onTouch = (event: TouchEvent) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      cancelAnimationFrame(frame.current);
      setView((now) => zoomAt(now, now.k * Math.exp(-event.deltaY / 100), pointOn(now, event.clientX, event.clientY)));
    };
    box.addEventListener("touchmove", onTouch, { passive: false });
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      box.removeEventListener("touchmove", onTouch);
      box.removeEventListener("wheel", onWheel);
    };
  }, []);

  /** A point of the screen, on the map. */
  const pointOn = ({ k, x, y }: View, clientX: number, clientY: number) => {
    const box = map.current!.getBoundingClientRect();
    return { x: x + ((clientX - box.left) / box.width) * (W / k), y: y + ((clientY - box.top) / box.height) * (H / k) };
  };

  /** Where a point of the map is in the frame, if it is in it. */
  const where = ({ x, y }: { x: number; y: number }) => {
    const [left, top] = [((x - view.x) * view.k) / W, ((y - view.y) * view.k) / H];
    return left < 0 || left > 1 || top < 0 || top > 1 ? null : { left: `${left * 100}%`, top: `${top * 100}%` };
  };

  const glide = (to: View) => {
    cancelAnimationFrame(frame.current);
    if (prefersReducedMotion()) return setView(to);
    const start = performance.now();
    const step = (time: number) => {
      const t = Math.min(1, Math.max(0, time - start) / 350);
      const part = 1 - (1 - t) ** 3;
      const k = view.k * (to.k / view.k) ** part;
      // The corner moves along with the size of what is shown, so the way there is straight.
      const way = to.k === view.k ? part : (1 / view.k - 1 / k) / (1 / view.k - 1 / to.k);
      setView(t === 1 ? to : clampView({ k, x: view.x + (to.x - view.x) * way, y: view.y + (to.y - view.y) * way }));
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  // The middle of the whole map is sea, so closer from there is the Philippines.
  const zoomBy = (times: number) => glide(times > 1 && groupPins(pins, view.k, width).length === 1 ? fitGroup(pins) : zoomAt(view, view.k * times, { x: view.x + W / view.k / 2, y: view.y + H / view.k / 2 }));

  const onPointerDown = ({ pointerId, clientX, clientY, button, isPrimary }: ReactPointerEvent) => {
    if (button) return;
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
    cancelAnimationFrame(frame.current);
    const other = [...all].find(([id]) => id !== pointerId)?.[1];
    all.set(pointerId, { x: clientX, y: clientY });
    setView((now) => {
      const [from, to] = [pointOn(now, before.x, before.y), pointOn(now, clientX, clientY)];
      if (!other) return clampView({ ...now, x: now.x + from.x - to.x, y: now.y + from.y - to.y });
      const still = pointOn(now, other.x, other.y);
      const [was, is] = [Math.hypot(from.x - still.x, from.y - still.y), Math.hypot(to.x - still.x, to.y - still.y)];
      const middle = (a: typeof still) => ({ x: (a.x + still.x) / 2, y: (a.y + still.y) / 2 });
      return zoomAt(now, now.k * (is / Math.max(was, 0.01)), middle(from), middle(to));
    });
  };
  const onPointerEnd = ({ pointerId }: ReactPointerEvent) => void fingers.current.delete(pointerId);

  const show = (name: string) => {
    setPlace(name);
    endHold();
    // Once the photos of the new place are there. Focus tells a screen reader, scrolling shows it on a phone.
    requestAnimationFrame(() => {
      const title = heading.current!;
      title.focus({ preventScroll: true });
      const { top } = title.getBoundingClientRect();
      if (top < 80 || top > window.innerHeight * 0.6) title.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
    });
  };

  return (
    <div className={styles.layout}>
      <div className={styles.side}>
        <div
          ref={map}
          role="group"
          aria-label="Map of South East Asia with my photos"
          className={styles.map}
          data-zoomed={view.k > 1 || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <svg viewBox={`${view.x} ${view.y} ${W / view.k} ${H / view.k}`} aria-hidden>
            <use href="/south-east-asia.svg#map" className={styles.land} />
            <use href="/philippines.svg#map" />
          </svg>
          {pinsOf(soon).map(({ place, x, y }) => {
            const at = where({ x, y });
            return at && <p key={place} className={styles.soon} style={at}>{place} <small>Soon here</small></p>;
          })}
          {groupPins(pins, view.k, width).map((group) => {
            const [first] = group;
            const at = where({ x: group.reduce((sum, pin) => sum + pin.x, 0) / group.length, y: group.reduce((sum, pin) => sum + pin.y, 0) / group.length });
            if (!at) return null;
            const total = group.reduce((sum, pin) => sum + pin.photos.length, 0);
            const alone = group.length === 1;
            const chosen = group.some((pin) => pin.place === place);
            return (
              <button
                key={first.place}
                type="button"
                className={styles.pin}
                data-group={!alone || undefined}
                data-chosen={chosen || undefined}
                aria-pressed={alone ? chosen : undefined}
                aria-label={alone ? `${first.place}, ${count(total)}` : `Zoom in on ${group.length === pins.length ? "the Philippines" : group.map((pin) => pin.place).join(", ")}, ${count(total)}`}
                style={at}
                onClick={() => (alone ? show(first.place) : glide(fitGroup(group)))}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(first.photos[0].file, "square")} alt="" width={240} height={240} draggable={false} />
                <span>{total}</span>
              </button>
            );
          })}
          <div className={styles.zoom} onPointerDown={(event) => event.stopPropagation()}>
            <button type="button" aria-label="Zoom in" aria-disabled={view.k >= MAX_ZOOM} onClick={() => zoomBy(2)}><Icon name="plus" /></button>
            <button type="button" aria-label="Zoom out" aria-disabled={view.k <= 1} onClick={() => zoomBy(0.5)}><Icon name="minus" /></button>
            <button type="button" aria-label="Show the whole map" aria-disabled={view.k <= 1} onClick={() => glide(WHOLE)}><Icon name="shrink" /></button>
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <ul aria-label="Places" className={styles.places}>
          {albums.map((album) => (
            <li key={album.place}>
              <button type="button" aria-pressed={album.place === place} onClick={() => show(album.place)}>
                {album.place} <span>{album.photos.length}<span className="sr-only"> {album.photos.length === 1 ? "photo" : "photos"}</span></span>
              </button>
            </li>
          ))}
        </ul>
        {children}
        <h2 ref={heading} tabIndex={-1} className={styles.title}>{place} <span>{count(photos.length)}</span></h2>
        <ul className={styles.grid}>
          {photos.map(({ file, alt }, i) => (
            <li key={file}>
              <button type="button" aria-haspopup="dialog" onClick={() => setOpen(i)}>
                <LazyPhoto file={file} alt={alt} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open !== null && <PhotoViewer photos={photos} first={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
