"use client";

import { useEffect, useRef, useState } from "react";
import styles from "@/components/draft/draft.module.css";
import { prefersReducedMotion } from "@/lib/utils";

/** The last button of a row to swipe: it brings the next ones, and at the end it goes back to the start. It is gone when the row fits. */
export function MoreButton() {
  const button = useRef<HTMLButtonElement>(null);
  const [fits, setFits] = useState(true);
  const [ended, setEnded] = useState(false);

  /** The row, the others in it, and where its visible part starts and stops. */
  const measure = () => {
    const row = button.current!.closest<HTMLElement>(`.${styles.controls}`)!;
    const { paddingLeft, paddingRight } = getComputedStyle(row), box = row.getBoundingClientRect();
    const others = [...row.querySelectorAll("button, a")].filter((one) => one !== button.current && one.getClientRects().length);
    return { row, others, from: box.left + parseFloat(paddingLeft), to: box.right - parseFloat(paddingRight) };
  };

  // After every render, as the other buttons in the row change with it.
  useEffect(() => {
    const { row, others } = measure();
    const check = () => {
      if (!button.current) return; // the page was left, and this effect is cleaned up a moment later
      const { others, from, to } = measure();
      const first = others[0]?.getBoundingClientRect(), last = others.at(-1)?.getBoundingClientRect();
      setFits(getComputedStyle(row).flexWrap === "wrap" || !first || !last || last.right - first.left <= to - from + 1);
      setEnded(row.scrollLeft > 2 && row.scrollLeft + row.clientWidth >= row.scrollWidth - 2);
    };
    const observer = new ResizeObserver(check);
    [row, ...others].forEach((one) => observer.observe(one));
    row.addEventListener("scroll", check, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", check);
    };
  });

  const go = () => {
    const { row, others, from, to } = measure();
    // The first one that is not all in sight comes to the left edge. One wider than the row is there already: then the one after it.
    const next = others.map((one) => one.getBoundingClientRect()).find(({ left, right }) => left > from + 2 && right > to - button.current!.offsetWidth);
    row.scrollTo({ left: ended ? 0 : next ? row.scrollLeft + next.left - from : row.scrollWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <button ref={button} type="button" hidden={fits} onClick={go} data-ended={ended} className={styles.more} aria-label={ended ? "Back to the first buttons" : "Show more buttons"}>
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
    </button>
  );
}
