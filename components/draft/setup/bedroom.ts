import { Box3, Group } from "three";
import { createAircon } from "./aircon";
import { createBed, createNightstand } from "./bed";
import { createFan } from "./fan";
import { at, block, join, paint, type Item } from "./kit";
import { AIRCON_AT, FAN_AT, FAN_SIZE, LEFT } from "./room";
import { createShell } from "./shell";

/* The rest of my bedroom, behind whoever looks at the desk. This file is only downloaded when a camera is about to turn that way.
   Nothing here throws a shadow or is a light: a new light would make every shader again, and the ceiling would shade the desk. */

export type Bedroom = ReturnType<typeof createBedroom>;

export function createBedroom() {
  const shell = createShell();
  const fan = at(createFan(), ...FAN_AT, 0, 2.4); // to where I sit
  fan.scale.setScalar(FAN_SIZE);
  const aircon = at(createAircon(), ...AIRCON_AT, 0, Math.PI / 2);
  const bed = at(createBed(), -0.1, 0, 3.55), nightstand = at(createNightstand(), 1.23, 0, 4.46);
  bed.scale.set(1.25, 1.12, 1.16); // it takes up more than half of the wall it stands at
  // The two ends of the balcony, made up.
  const outside = paint("#8d9290", 0.9);
  const ends = join([-2.95, 4.95].map((z) => at(block(1.3, 2.6, 0.05, outside), LEFT - 0.65, 1.2, z)));
  const cooling: Record<"fan" | "aircon", Item> = { fan, aircon };
  const all = new Group().add(shell, fan, aircon, bed, nightstand, ends);
  all.updateMatrixWorld(true);
  return Object.assign(all, {
    cooling,
    /** What a visitor's camera can't go into. */
    solid: [fan, bed, nightstand].map((thing) => new Box3().setFromObject(thing)),
    night: shell.userData.night,
    update: (seconds: number) => { for (const one of [fan, aircon]) one.userData.update?.(seconds); },
  });
}
