import { graphics, type Graphics } from "./graphics";

/** What the browser tells about the device. Safari and Firefox leave out memory and connection. */
export type Signs = { graphics?: Graphics; saveData?: boolean; connection?: string; cores?: number; memory?: number; stuttered?: boolean };

/** How the 3D desk comes: by itself, after a press on a button, after a press with a warning, or never. Only clear signs count: a slow device that gives none is caught by its stutter. */
export function how3D({ graphics, saveData, connection, cores, memory, stuttered }: Signs): "auto" | "ask" | "warn" | "never" {
  if (graphics === "none") return "never";
  if (graphics === "software") return "warn";
  const slowNet = saveData || ["slow-2g", "2g", "3g"].includes(connection ?? "");
  // The number of cores counts only beside the memory: browsers that hide the one also give a false low number for the other.
  const weak = memory !== undefined && (memory <= 2 || (cores ?? 8) <= 2);
  return stuttered || slowNet || weak ? "ask" : "auto";
}

const KEY = "slow-3d";
let stuttered: boolean | undefined; // read once: a stutter in this visit counts from the next one

export function readSigns(): Signs {
  const { connection, deviceMemory, hardwareConcurrency } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
  if (stuttered === undefined) {
    try { stuttered = localStorage.getItem(KEY) !== null; } catch { stuttered = false; } // storage can be blocked
  }
  return { saveData: connection?.saveData, connection: connection?.effectiveType, cores: hardwareConcurrency, memory: deviceMemory, stuttered };
}

/** True when 3D may load without being asked for. */
export const loadsAlone = async () => how3D({ ...readSigns(), graphics: await graphics() }) === "auto";

/** The next visit on this device shows the button. */
function rememberSlow() {
  try { localStorage.setItem(KEY, "1"); } catch {}
}

/** Tells once when the 3D clearly stutters: two times in a row, 60 pictures came over 21 ms late on average. One time can be the page still settling, and 17 ms late is a phone or laptop that saves its battery. When it begins in the first 8 seconds it is the device, and that is remembered. Later it can be another program. */
export function watchStutter(remember = rememberSlow) {
  let counted = 0, since = 0, allowed = 0, bad = 0, told = false;
  let began: number | undefined, badSince = 0;
  const reset = (time: number) => { counted = allowed = 0; since = time; };
  return {
    /** After a pause, which is no stutter. */
    reset: (time: number) => { reset(time); bad = 0; began ??= time; },
    /** Call for each picture, with the time it should take. */
    stutters(time: number, step: number) {
      allowed += step;
      if (++counted < 60) return false;
      bad = time - since > allowed + 60 * 21 ? bad + 1 : 0;
      if (bad === 1) badSince = since;
      reset(time);
      if (told || bad < 2) return false;
      if (badSince - (began ?? 0) < 8000) remember(); // by the clock: some screens show 240 pictures a second
      return told = true;
    },
  };
}
