"use client";

import { useChat } from "@/components/providers/ChatProvider";
import styles from "./AskMe.module.css";

/** The bubble of "Ask me" for About me and the footer, which have their own of him. `className` says along which part of him it is: it stays on the screen as long as that does. Only for pointers, and not focused: the keyboard has the button in the corner. */
export function AskMe({ className }: { className: string }) {
  const { openChat } = useChat();
  return (
    <div aria-hidden className={`${styles.along} ${className} print:hidden`}>
      <button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onClick={openChat} className={styles.bubble}>Ask me</button>
    </div>
  );
}
