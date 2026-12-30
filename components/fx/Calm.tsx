"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Each block fades up once, as it comes onto the screen. Done in script: scroll timelines are missing from older iPhones and Firefox. */
export function Calm() {
  const page = usePathname(); // Again on each page reached by a link.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = new Set<HTMLElement>();
    const show = (el: HTMLElement) => {
      el.style.opacity = "";
      delete el.dataset.wait;
      waiting.delete(el);
      seen.unobserve(el);
    };
    const seen = new IntersectionObserver(
      (entries) => {
        let turn = 0; // Those arriving together go one after another.
        for (const { isIntersecting, target, boundingClientRect } of entries) {
          if (!isIntersecting) continue;
          const el = target as HTMLElement;
          show(el);
          if (el.matches(".marked") || boundingClientRect.bottom < 0) continue; // The stroke draws by CSS; jumped past needs nothing.
          // One keyframe: it ends on whatever the element already has, so a turned or dragged paper stays put.
          el.animate({ opacity: 0, transform: "translateY(48px)", offset: 0 }, { duration: 800, delay: Math.min(turn++, 6) * 100, /* a long list must not stay blank for seconds */ easing: "ease-out", fill: "backwards" });
        }
      },
      // The huge top margin counts blocks jumped past (a menu link, the End key) as seen, so none is left blank.
      { rootMargin: "100000px 0px -10% 0px" },
    );
    for (const el of document.querySelectorAll<HTMLElement>("#main-content :is(.reveal, [data-loose], [data-each] > *, .marked)")) {
      if (el.matches(".reveal")) el.style.animation = "none"; // Instead of the scroll-linked one; others, like the flying bear, keep theirs.
      if (el.getBoundingClientRect().top < innerHeight * 0.9) continue; // On screen already: left alone.
      if (el.matches(".marked")) el.dataset.wait = "";
      else el.style.opacity = "0";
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
  }, [page]);
  return null;
}
