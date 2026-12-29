"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { addSpot, type Spot } from "./onStage";
import styles from "./Peek.module.css";
import { SCENES } from "./scenes";

/** Where "Ask me" flies to when the visitor stops at a section, and does something at its edge (ChatGuy.tsx). Goes right before the section, and takes no room. */
export function Peek({ at }: { at: Spot }) {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => addSpot(at, place.current!), [at]);
  const { width, above, below } = SCENES[at].size;
  return (
    <div aria-hidden className="relative print:hidden">
      <div ref={place} className={cn(styles.place, styles[at])} style={{ "--width": width, "--above": above, "--below": below } as CSSProperties} />
    </div>
  );
}
