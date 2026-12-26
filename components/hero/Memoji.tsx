"use client";

import { useEffect, useId, useRef } from "react";
import { cn, prefersReducedMotion } from "@/lib/utils";

const LEFT_EYE = "M181 252C186 240 196 236.5 206 236.5C218 236.5 227 244 230.5 256C230 266 218 271.5 206 271.5C194 271 184 262 181 252Z";
const RIGHT_EYE = "M323.3 252C318.3 240 308.3 236.5 298.3 236.5C286.3 236.5 277.3 244 273.8 256C274.3 266 286.3 271.5 298.3 271.5C310.3 271 320.3 262 323.3 252Z";
const MAX_X = 8;
const MAX_Y = 5;

function Eye({ shape, cx, id }: { shape: string; cx: number; id: string }) {
  return (
    <>
      <clipPath id={id}>
        <path d={shape} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <path d={shape} fill="#eeeee8" />
        <g data-iris>
          <circle cx={cx} cy="253.8" r="16" fill="#45463e" />
          <circle cx={cx + 1.5} cy="256" r="12.5" fill="#6a6a62" opacity="0.55" />
          <circle cx={cx + 0.5} cy="252.8" r="10.8" fill="#050505" />
          <circle cx={cx - 5.8} cy="247.6" r="3.6" fill="#fff" />
        </g>
        <rect data-lid x={cx - 28} y="234" width="56" height="40" fill="#d6a983" style={{ transform: "translateY(-42px)" }} />
      </g>
    </>
  );
}

/** Christian's memoji. The eyes follow the pointer, and it wears headphones while music plays. */
export function Memoji({ listening, className }: { listening: boolean; className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const id = useId();

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || prefersReducedMotion()) return;

    const irises = svg.querySelectorAll<SVGGElement>("[data-iris]");
    const lids = svg.querySelectorAll<SVGRectElement>("[data-lid]");
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;

    const tick = () => {
      now.x += (target.x - now.x) * 0.18;
      now.y += (target.y - now.y) * 0.18;
      irises.forEach((iris) => {
        iris.style.transform = `translate(${now.x.toFixed(2)}px, ${now.y.toFixed(2)}px)`;
      });
      const settled = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) < 0.05;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const look = (event: PointerEvent) => {
      const box = svg.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height * 0.52);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, distance / 260);
      target.x = (dx / distance) * MAX_X * reach;
      target.y = (dy / distance) * MAX_Y * reach;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const blink = window.setInterval(() => {
      if (document.hidden) return;
      lids.forEach((lid) =>
        lid.animate(
          [
            { transform: "translateY(-42px)" },
            { transform: "translateY(0)", offset: 0.5 },
            { transform: "translateY(-42px)" },
          ],
          { duration: 190, easing: "ease-in-out" },
        ),
      );
    }, 4600);

    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("pointerdown", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      window.removeEventListener("pointerdown", look);
      window.clearInterval(blink);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox="70 26 360 418"
      className={className}
      role="img"
      aria-label={
        listening
          ? "Cartoon of Christian behind a laptop, wearing headphones"
          : "Cartoon of Christian peeking over a laptop"
      }
    >
      <g className={cn(listening && "memoji-bob")}>
        <image href="/memoji/head.webp" width="500" height="500" />
        <Eye shape={LEFT_EYE} cx={206.2} id={`${id}-l`} />
        <Eye shape={RIGHT_EYE} cx={298.1} id={`${id}-r`} />
        <g
          style={{
            opacity: listening ? 1 : 0,
            transform: listening ? "none" : "translateY(-40px)",
            transition: "opacity 200ms, transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <path d="M143 250C128 110 170 45 252 45S376 110 361 250" fill="none" stroke="#0570b5" strokeWidth="13" strokeLinecap="round" />
          <rect x="122" y="212" width="32" height="68" rx="15" fill="#0993e5" />
          <rect x="350" y="212" width="32" height="68" rx="15" fill="#0993e5" />
          <rect x="128" y="224" width="6" height="44" rx="3" fill="#ffd600" />
          <rect x="370" y="224" width="6" height="44" rx="3" fill="#ffd600" />
        </g>
      </g>
      <image href="/memoji/body.webp" width="500" height="500" />
    </svg>
  );
}
