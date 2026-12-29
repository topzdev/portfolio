import { cardName } from "./graphicsCard";

/** Names browsers give to 3D drawn by the processor. An unknown or hidden name counts as a graphics card. */
export const isSoftware = (renderer: string) => /swiftshader|basic render|llvmpipe|softpipe|software/i.test(renderer);

/** Asks in a worker. Null when it can't tell, for example in a browser without WebGL in workers. */
const askAside = () => new Promise<string | null>((done) => {
  let worker: Worker | undefined;
  let late: ReturnType<typeof setTimeout> | undefined;
  const settle = (name: string | null) => {
    clearTimeout(late);
    worker?.terminate();
    done(name);
  };
  try {
    worker = new Worker(new URL("./graphics.worker.ts", import.meta.url));
    worker.onmessage = ({ data }: MessageEvent<string | null>) => settle(data);
    worker.onerror = worker.onmessageerror = () => settle(null);
    late = setTimeout(settle, 5000, null);
  } catch {
    settle(null);
  }
});

let fast: Promise<boolean> | undefined;

/** False without WebGL 2 or a graphics card: the 3D would then freeze the page. Not `failIfMajorPerformanceCaveat`: Chrome's SwiftShader passes it. */
export const drawsFast = () => fast ??= askAside().then((aside) => {
  // A spare canvas, so three.js neither logs nor throws where there is no WebGL.
  const name = aside ?? cardName(document.createElement("canvas"));
  return name !== null && !isSoftware(name);
});
