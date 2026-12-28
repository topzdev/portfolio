export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Ends the hold of the page at its footer (Hold.tsx) until it is further up: a jump would be too short by what the hold takes of it. */
export function endHold(): void {
  const hold = document.querySelector<HTMLElement>('[data-hold="on"]');
  if (!hold) return;
  const seen = hold.firstElementChild!.getBoundingClientRect().top;
  hold.dataset.hold = "off";
  // What is on the screen stays where it is.
  window.scrollBy({ top: hold.firstElementChild!.getBoundingClientRect().top - seen, behavior: "instant" });
}

export function scrollToSection(id: string): void {
  endHold();
  document.getElementById(id)?.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

const PREFILL_EVENT = "contact:prefill";

/** Puts a message in the contact form and scrolls to it. */
export function prefillContact(message: string): void {
  window.dispatchEvent(new CustomEvent(PREFILL_EVENT, { detail: message }));
  scrollToSection("contact");
}

export function onContactPrefill(handler: (message: string) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<string>).detail);
  window.addEventListener(PREFILL_EVENT, listener);
  return () => window.removeEventListener(PREFILL_EVENT, listener);
}
