/** What someone can ask the Echo Dot for. `light` is a colour of the LED strip, `room` the light in my bedroom, `cool` my fan and my aircon. */
export type Order =
  | { light: "RGB" | "Orange" | "Red" | "Pink" | "Purple" | "Blue" | "Cyan" | "Green" | "White" }
  | { room: "on" | "off" }
  | { cool: ("fan" | "aircon")[]; to: "on" | "off" }
  | { music: "play" | "stop" | "next" | "previous" };

const COLOURS = {
  RGB: "rgb|r g b|rainbow", Orange: "orange", Red: "red|read", Pink: "pink", Purple: "purple|violet", Blue: "blue|blew", Cyan: "cyan|teal|aqua", Green: "green", White: "white",
} as const; // "read" and "blew" are how a browser may write what it heard

const COOLERS = { fan: "fans?|ventilator", aircon: "air ?-?con(s|ditioners?|ditioning)?|a\\/?c" } as const;

/** Finds the order in a sentence. Null when there is none. */
export function understand(said: string): Order | null {
  const has = (words: string) => new RegExp(`\\b(${words})\\b`, "i").test(said);
  const cool = (["fan", "aircon"] as const).filter((name) => has(COOLERS[name]));
  if (cool.length) {
    if (has("off|stop|shut|disable")) return { cool, to: "off" };
    if (has("on|start|open|enable")) return { cool, to: "on" };
  }
  const lights = has("lights?|lamps?|leds?|strip");
  if (!lights) {
    if (has("next|skip")) return { music: "next" };
    if (has("previous|last song|go back")) return { music: "previous" };
    if (has("stop|pause|quiet") || (has("music|songs?") && has("off"))) return { music: "stop" };
    if (has("play|resume") || has("music|songs?")) return { music: "play" };
  }
  if (lights && has("off")) return { room: "off" };
  for (const [light, words] of Object.entries(COLOURS)) if (has(words)) return { light } as Order;
  if (lights && has("on")) return { room: "on" };
  return null;
}
