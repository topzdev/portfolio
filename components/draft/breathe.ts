/** Lets the page react between two pieces of work. It needs nothing else, so it stays out of the 3D download. */
export function breathe(): Promise<void> {
  // Not setTimeout: after a few in a row it waits 4 ms each time.
  const { scheduler } = globalThis as { scheduler?: { yield?: () => Promise<void> } };
  if (scheduler?.yield) return scheduler.yield();
  return new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      done();
    };
    port2.postMessage(null);
  });
}
