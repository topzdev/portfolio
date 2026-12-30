"use client";

import type { ReactNode } from "react";

/** A list that tells its CSS where the mouse is: `--px` runs from -1 at its left edge to 1 at its right. */
export function FollowPointer({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <ul
      data-each
      className={className}
      onPointerMove={({ currentTarget, clientX, pointerType }) => {
        if (pointerType !== "mouse") return;
        const { left, width } = currentTarget.getBoundingClientRect();
        currentTarget.style.setProperty("--px", (((clientX - left) / width) * 2 - 1).toFixed(3));
      }}
      onPointerLeave={({ currentTarget }) => currentTarget.style.removeProperty("--px")}
    >
      {children}
    </ul>
  );
}
