"use client";

import { useEffect } from "react";

/** Each block fades up once, as it comes onto the screen. Done in script: scroll timelines are missing from older iPhones and Firefox. */
export function Calm() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = new Set<HTMLElement>();
    const show = (el: HTMLElement) => {
      el.style.opacity = "";
      waiting.delete(el);
      seen.unobserve(el);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          const el = target as HTMLElement;
          show(el);
          // One keyframe: it ends on whatever the element already has, so a turned or dragged paper stays put.
          el.animate({ opacity: 0, transform: "translateY(48px)", offset: 0 }, { duration: 800, easing: "ease-out" });
        }
      },
      // The huge top margin counts blocks jumped past (a menu link, the End key) as seen, so none is left blank.
      { rootMargin: "100000px 0px -10% 0px" },
    );
    for (const el of document.querySelectorAll<HTMLElement>("#main-content :is(.reveal, [data-loose])")) {
      el.style.animation = "none"; // Instead of the scroll-linked `.reveal`.
      if (el.getBoundingClientRect().top < innerHeight * 0.9) continue; // On screen already: left alone.
      el.style.opacity = "0";
      waiting.add(el);
      seen.observe(el);
    }
    const all = () => waiting.forEach(show);
    addEventListener("beforeprint", all);
    return () => {
      removeEventListener("beforeprint", all);
      all();
      seen.disconnect();
    };
  }, []);
  return null;
}
