"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { SongBar } from "@/components/draft/SongPlayer";
import { useChat } from "@/components/providers/ChatProvider";
import { useMusic } from "@/components/providers/MusicProvider";
import { cn, prefersReducedMotion } from "@/lib/utils";

/** The bigger players, such as the one on the desk, that are not just hidden. */
const biggerOnes = () =>
  [...document.querySelectorAll<HTMLElement>('[aria-label="Music player"]')]
    // One that is still fading in counts: it is at no opacity for its first moment.
    .filter((player) => !player.closest("[data-dock]") && (player.getAnimations().length > 0 || (player.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true)))
    .map((player) => player.getBoundingClientRect())
    .filter((box) => box.height > 0);

/** Grows out of where the big player was, just under the header, or else rises from below. */
function arrive(dock: HTMLElement, from: DOMRect | null) {
  if (prefersReducedMotion()) return;
  const spot = dock.offsetLeft, to = dock.getBoundingClientRect();
  const start = from
    ? `translate(${from.left - to.left}px, ${Math.min(Math.max(from.top, 64), window.innerHeight - from.height) - to.top}px) scale(${from.width / to.width})`
    : "translateY(1.5rem)";
  const flight = dock.animate([{ transformOrigin: "0 0", transform: start, opacity: 0.3 }, { transformOrigin: "0 0", transform: "none", opacity: 1 }], { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  // "Ask me" can send the card to the other side on the way, and then it must aim again. Checked before each frame is painted.
  const watch = () => {
    if (!dock.isConnected || flight.playState !== "running") return;
    if (dock.offsetLeft === spot) return void requestAnimationFrame(watch);
    flight.cancel();
    arrive(dock, from);
  };
  requestAnimationFrame(watch);
}

/** A compact copy of the desk's player that follows the visitor around once music has been started. */
export function MusicDock() {
  const { active, musicOn, close } = useMusic();
  const { isOpen: chatting } = useChat();
  const pathname = usePathname();
  const on = active || musicOn;
  const [covered, setCovered] = useState(true); // until the first look
  // Loaded only once there is music, so that other pages do not carry the desk's styles.
  const [Card, setCard] = useState<typeof SongBar | null>(null);
  const big = useRef<DOMRect | null>(null); // where the big player was last seen, on this page
  const land = useCallback((dock: HTMLDivElement | null) => {
    if (!dock) return;
    arrive(dock, big.current);
    // "Ask me" stands on the card, so he is told how far up it reaches (ChatGuy.module.css).
    const root = document.documentElement;
    const size = new ResizeObserver(() => root.style.setProperty("--dock-height", `${window.innerHeight - dock.offsetTop}px`));
    size.observe(dock);
    return () => {
      size.disconnect();
      root.style.removeProperty("--dock-height");
    };
  }, []);

  // The desk's players come, go and move with the 3D, so this looks again and again, as ChatGuy does.
  useEffect(() => {
    if (!on) return;
    void import("@/components/draft/SongPlayer").then((module) => setCard(() => module.SongBar));
    big.current = null;
    const look = () => {
      const boxes = biggerOnes();
      big.current = boxes[0] ?? big.current;
      setCovered(boxes.some(({ top, height }) => top + height / 2 > 64 && top + height / 2 < window.innerHeight));
    };
    look();
    const again = setInterval(look, 300);
    window.addEventListener("scroll", look, { passive: true });
    return () => {
      clearInterval(again);
      window.removeEventListener("scroll", look);
    };
  }, [on, pathname]);

  if (!on || covered || !Card) return null;

  return (
    <div
      ref={land}
      data-dock
      data-chatting={chatting || undefined}
      className={cn(
        // It floats low on the screen, in front of "Ask me", who peeks over it. On a phone from side to side.
        "@container fixed inset-x-3 bottom-3 z-[41] sm:right-auto sm:left-4 print:hidden",
        // Beside the chat panel, not under it.
        chatting ? "sm:w-[clamp(12rem,calc(100vw-28.5rem),26rem)]" : "sm:w-[26rem]",
      )}
      style={{ margin: "0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)" }}
    >
      <Card compact onStop={close} />
    </div>
  );
}
