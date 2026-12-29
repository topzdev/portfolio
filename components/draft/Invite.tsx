import styles from "@/components/draft/draft.module.css";
import { Hand } from "@/components/draft/HowTo";
import type { Waiting } from "@/components/draft/whenAsked";

/** Says how to get the 3D desk. On a slow device it is a button. */
export function Invite({ press, slow, failed }: Waiting) {
  const hand = <svg viewBox="0 0 24 24" aria-hidden><Hand /></svg>;
  if (failed) return <p className={styles.invite}>The 3D desk could not load.</p>;
  if (!press) return <p className={styles.invite}>{hand}Tap or swipe for 3D</p>;
  const verb = window.matchMedia("(pointer: coarse)").matches ? "Tap" : "Click"; // only drawn after the page has loaded
  return <button type="button" className={styles.invite} onClick={press}>{hand}<span>{verb} for 3D{slow && <small>May be slow on this device</small>}</span></button>;
}
