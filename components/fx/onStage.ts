import { type RefObject, useSyncExternalStore } from "react";

const actors = new Set<unknown>();
const listeners = new Set<() => void>();

/** Says whether one of the big versions of him is on the screen, so that the next one waits: only the small one in the corner stays with it. */
export function setOnStage(who: unknown, on: boolean): void {
  if (on === actors.has(who)) return;
  if (on) actors.add(who);
  else actors.delete(who);
  listeners.forEach((tell) => tell());
}

/** Calls `tell` when anyone comes or goes. Returns how to stop that. */
export const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => { listeners.delete(tell); };
};

/** `but` is the one who asks, if that is one of them. */
export const isOnStage = (but?: unknown) => actors.size > (actors.has(but) ? 1 : 0);

export function useOnStage(but?: RefObject<unknown>): boolean {
  return useSyncExternalStore(subscribe, () => isOnStage(but?.current), () => false);
}
