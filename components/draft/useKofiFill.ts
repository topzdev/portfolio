import { useEffect, useRef } from "react";

const EVERY = 5000;
const LISTEN_FOR = 15 * 60_000;
const LATE = 45 * 60_000; // how long after that a return to the tab still looks

/** Call what it returns when the visitor opens Ko-fi: `onDonation` then runs for each donation that arrives.
   shortcut: Ko-fi can't say which visitor paid, so anyone who is listening sees any donation. */
export function useKofiFill(onDonation: () => void) {
  const latest = useRef(onDonation);
  const end = useRef(0);
  const stop = useRef<() => void>(undefined);
  useEffect(() => { latest.current = onDonation; });
  useEffect(() => () => stop.current?.(), []);

  return () => {
    const listening = Date.now() < end.current;
    end.current = Date.now() + LISTEN_FOR;
    if (listening) return; // a new start would take a donation that just arrived for an old one
    stop.current?.();
    let seen: string | null | undefined; // undefined until the first answer, which fills nothing
    let busy = false; // two at once could answer out of order and fill twice
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch("/api/kofi", { cache: "no-store" });
        if (response.ok) {
          const { last } = (await response.json()) as { last: string | null };
          if (seen !== undefined && last !== seen) latest.current();
          seen = last;
        }
      } catch {} // offline: the next check tries again
      busy = false;
    };
    const timer = setInterval(() => {
      if (Date.now() >= end.current) clearInterval(timer);
      else if (!document.hidden) void check();
    }, EVERY);
    // Back from Ko-fi's tab: look at once, also a while after the time is up.
    const onReturn = () => { if (!document.hidden && Date.now() < end.current + LATE) void check(); };
    document.addEventListener("visibilitychange", onReturn);
    stop.current = () => { clearInterval(timer); document.removeEventListener("visibilitychange", onReturn); };
    void check();
  };
}
