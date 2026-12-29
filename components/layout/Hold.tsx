"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { LIFT, SCENES } from "@/components/fx/scenes";
import { endHold } from "@/lib/utils";
import styles from "./Footer.module.css";

const { size, count } = SCENES.lift;
const sizes = { "--width": size.width, "--above": size.above, "--below": size.below, "--lift": LIFT, "--count": count, "--last": `${(1 - count) * 100}%` } as CSSProperties;

/** Around `main` and the footer of a page: holds them where they are for a while when the footer is there, so that scrolling lifts its door (Footer.module.css). */
export function Hold({ children }: { children: ReactNode }) {
  const hold = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const main = hold.current!.querySelector("main")!;
    const observer = new ResizeObserver(() => {
      const { current: box } = hold;
      if (!box) return;
      if (!box.style.getPropertyValue("--main")) box.dataset.hold = "on";
      box.style.setProperty("--main", `${main.getBoundingClientRect().height}px`);
    });
    observer.observe(main);

    // A link to a section, the focus of the keyboard and a search in the page.
    const follow = (event: MouseEvent) => {
      if ((event.target as Element).closest?.('a[href*="#"]')) endHold();
    };
    const focused = (event: FocusEvent) => {
      if ((event.target as Element).matches(":focus-visible")) endHold();
    };
    const search = (event: KeyboardEvent) => {
      if (event.key === "F3" || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f")) endHold();
    };
    const holdAgain = () => {
      const { dataset, firstElementChild: held } = box; // not the ref: a page being left can still scroll once it is cleared
      if (dataset.hold === "off" && window.scrollY < -parseFloat(getComputedStyle(held!).top) - 1) dataset.hold = "on";
    };
    const box = hold.current!;
    document.addEventListener("click", follow, true);
    document.addEventListener("keydown", search);
    box.addEventListener("focusin", focused);
    window.addEventListener("scroll", holdAgain, { passive: true });
    return () => {
      observer.disconnect();
      document.removeEventListener("click", follow, true);
      document.removeEventListener("keydown", search);
      box.removeEventListener("focusin", focused);
      window.removeEventListener("scroll", holdAgain);
    };
  }, []);

  return (
    // Not sticky before the whole page is there. While only its first screen is, Safari takes it for a bar at the edge, and keeps the strip under its toolbar solid from then on.
    <div ref={hold} data-hold="off" className={styles.hold} style={sizes}>
      <div className={styles.held}>{children}</div>
    </div>
  );
}
