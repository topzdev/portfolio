"use client";

import { Children, cloneElement, useEffect, useRef, useState, type KeyboardEvent as KeyPress, type ReactElement, type ReactNode } from "react";
import { MoreButton } from "@/components/draft/MoreButton";
import styles from "@/components/draft/draft.module.css";
import { prefersReducedMotion } from "@/lib/utils";

/** The buttons for the things on my desk. Without 3D (`still`) everyone sees them. With it they are a strip that only the Tab key brings up. */
export function ThingRow({ still, home, children }: { still: boolean; home: boolean; children: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [tabbing, setTabbing] = useState(false); // :focus-visible can't tell: after a mouse click, Escape makes it match too
  const items = Children.toArray(children) as ReactElement<{ tabIndex?: number }>[];

  useEffect(() => {
    if (still) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
      // Focus was resting here unseen, so this Tab only shows where it is.
      if (!tabbing && bar.current?.contains(document.activeElement)) event.preventDefault();
      setTabbing(true);
    };
    // Not in the strip itself, or it would be gone before the click arrives.
    const onPointer = (event: PointerEvent) => {
      if (!bar.current?.contains(event.target as Node)) setTabbing(false);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [still, tabbing]);

  // Above the question box, and above whatever else would be under it on this screen.
  useEffect(() => {
    const strip = bar.current, over = strip?.parentElement;
    if (still || !strip || !over) return;
    const others = [...over.querySelectorAll<HTMLElement>(`.${styles.ask}, .${styles.intro}, .${styles.cardSlot} > div, .${styles.controls}`)];
    // Offsets, because a card is still moving while it rises in.
    const observer = new ResizeObserver(() => {
      const left = strip.offsetLeft - strip.offsetWidth / 2;
      const under = others.filter((one) => one.offsetHeight && one.offsetLeft < left + strip.offsetWidth && one.offsetLeft + one.offsetWidth > left);
      strip.style.bottom = `calc(${over.clientHeight - Math.min(over.clientHeight - 20, ...under.map((one) => one.offsetTop))}px + 0.6rem)`;
    });
    [over, ...others].forEach((one) => observer.observe(one));
    return () => observer.disconnect();
  });

  useEffect(() => {
    const row = list.current, item = row?.children[at] as HTMLElement | undefined;
    if (still || !row || !item) return;
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: tabbing && !prefersReducedMotion() ? "smooth" : "auto" });
  }, [still, at, tabbing]);

  const move = (to: number) => (list.current?.children[(to + items.length) % items.length] as HTMLElement).focus({ preventScroll: true });
  const onKeyDown = (event: KeyPress) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape" && home) return setTabbing(false);
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: items.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    move(to);
  };
  const arrow = (by: number) => (
    <button type="button" aria-hidden tabIndex={-1} onClick={() => move(at + by)}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={by < 0 ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} /></svg>
    </button>
  );

  return (
    <div ref={bar} className={still ? styles.controls : styles.strip} data-spare={!still} data-tabbing={tabbing} role={still ? "group" : "toolbar"} aria-label="Things on my desk"
      onKeyDown={still ? undefined : onKeyDown} onMouseDown={still ? undefined : (event) => event.preventDefault() /* focus stays, and with it the strip */}>
      {!still && arrow(-1)}
      <div key="list" ref={list} className={still ? "contents" : styles.stripList}
        onFocus={(event) => setAt([...event.currentTarget.children].indexOf(event.target))}
        onClick={(event) => event.detail && setTabbing(false)}>
        {still ? items : items.map((item, index) => cloneElement(item, { tabIndex: index === at ? 0 : -1 }))}
      </div>
      {!still && <span aria-hidden>{at + 1} of {items.length}</span>}
      {still ? <MoreButton /> : arrow(1)}
    </div>
  );
}
