/** Runs `then` once the page has loaded, so that it takes nothing from what is on the screen first. Returns how to call it off. */
export function afterLoad(then: () => void): () => void {
  if (document.readyState === "complete") then();
  else window.addEventListener("load", then, { once: true });
  return () => window.removeEventListener("load", then);
}
