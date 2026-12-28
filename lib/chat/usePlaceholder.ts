"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/utils";

const TYPE_MS = 40;
const READ_MS = 4000;

/** Types `questions` one by one as the placeholder of an input. It holds the question while the visitor is in the input. */
export function usePlaceholder(questions: string[]) {
  const input = useRef<HTMLInputElement>(null);
  /** The question on show, or null while the input still has its own placeholder. */
  const shown = useRef<string | null>(null);

  useEffect(() => {
    const field = input.current;
    if (!field) return;
    if (prefersReducedMotion()) {
      field.placeholder = shown.current = questions[0]; // no typing, but Enter still has a question to ask
      return;
    }
    let next = 0;
    let letters = 0;
    let timer = window.setTimeout(step, READ_MS);
    // A visitor who gets there before the first question doesn't wait for it.
    const hurry = () => {
      if (shown.current !== null) return;
      window.clearTimeout(timer);
      step();
    };
    field.addEventListener("focus", hurry);
    function step() {
      const typing = shown.current !== null && letters < shown.current.length;
      if (typing) field!.placeholder = shown.current!.slice(0, ++letters);
      else if (shown.current === null || document.activeElement !== field) {
        shown.current = questions[next++ % questions.length];
        field!.placeholder = shown.current.slice(0, (letters = 1));
      }
      timer = window.setTimeout(step, shown.current && letters < shown.current.length ? TYPE_MS : READ_MS);
    }
    return () => {
      window.clearTimeout(timer);
      field.removeEventListener("focus", hurry);
    };
  }, [questions]);

  return { input, shown };
}
