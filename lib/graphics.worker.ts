/* The first WebGL of a visit waits up to 0.4 s for the graphics card to wake up. Here that holds up nothing. */
import { cardName } from "./graphicsCard";

self.postMessage(cardName(new OffscreenCanvas(1, 1)));
