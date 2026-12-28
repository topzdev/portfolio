/* Paints the big textures of the room beside the page, which is busy with everything else then. */
import { pixels, RECIPES, type Painting } from "./roomPixels";

const all = (Object.keys(RECIPES) as Painting[]).map((name) => [name, pixels(name)] as const);
self.postMessage(all, { transfer: all.map(([, data]) => data.buffer) });
