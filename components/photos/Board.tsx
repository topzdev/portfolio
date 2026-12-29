"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import styles from "@/components/photos/Board.module.css";

/** Cards and photos lying on a board: its direct children. With a mouse they can be moved around, on a phone the page just scrolls past them. */
export function Board({ children }: { children: ReactNode }) {
  const held = useRef<{ item: HTMLElement; x: number; y: number; low: [number, number]; high: [number, number] } | null>(null);
  const top = useRef(1);

  const onPointerDown = ({ target, currentTarget: board, pointerType, button, pointerId, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
    if (pointerType !== "mouse" || button) return;
    const item = [...board.children].find((child) => child.contains(target as Node)) as HTMLElement | undefined;
    if (!item) return;
    const [x = 0, y = 0] = item.style.translate.split(" ").map((part) => parseFloat(part) || 0);
    const [box, own] = [board.getBoundingClientRect(), item.getBoundingClientRect()];
    // It stays on the board.
    held.current = { item, x: clientX - x, y: clientY - y, low: [x + box.left - own.left, y + box.top - own.top], high: [x + box.right - own.right, y + box.bottom - own.bottom] };
    item.style.zIndex = `${++top.current}`;
    board.setPointerCapture(pointerId);
  };
  const onPointerMove = ({ clientX, clientY }: PointerEvent) => {
    if (!held.current) return;
    const { item, x, y, low, high } = held.current;
    item.style.translate = `${Math.min(high[0], Math.max(low[0], clientX - x))}px ${Math.min(high[1], Math.max(low[1], clientY - y))}px`;
  };
  const drop = () => void (held.current = null);

  return (
    <div className={styles.board} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={drop} onPointerCancel={drop}>
      {children}
    </div>
  );
}
