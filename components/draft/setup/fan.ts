import { BoxGeometry, DoubleSide, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry, Vector2, type Material } from "three";
import { prefersReducedMotion } from "@/lib/utils";
import { at, block, join, paint, type Item } from "./kit";
import { rod, sheet } from "./room";

/* The Xiaomi Smart Standing Fan 2 Pro: 343 mm wide and 1001 mm tall. The other sizes are measured off Xiaomi's own pictures.
   The head is built lying on its back, facing up along y, and is then turned to face +z. */

const TALL = 1.001, RADIUS = 0.1715, AXLE = TALL - RADIUS;
const COLUMN = 0.765, BEHIND = -0.03; // where the column ends, and how far behind the middle of the base it stands
const REACH = 0.106; // from the column to the middle of the head's ring
const CAP = 0.0455, RIM = 0.169, SPOKES = 100;
const HUB = 0.032, HOOP = 0.096, TIP = 0.143;
const SPIN = 11; // radians a second: 60 pictures a second still show 7 blades turning the right way, and so do 30
const SWING = MathUtils.degToRad(35), PERIOD = 9, SPOOL = 1.8;

/** Turns [radius, height] points around y. A point given twice makes a crisp edge. */
const turned = (points: number[][], material: Material, sides = 64) =>
  new Mesh(new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides), material);

/** The front bulges out to the flat cap; the back runs down to the motor in a flatter cone. */
const front = (radius: number) => 0.017 + 0.026 * (1 - ((radius - CAP) / (RIM - CAP)) ** 2);
const back = (radius: number) => -0.017 - 0.023 * (1 - ((radius - CAP) / (RIM - CAP)) ** 1.3);

/** A ring of thin ribs that follow a curve from the middle to the rim. */
function grille(height: (radius: number) => number, material: Material) {
  const rib = new BoxGeometry(RIM - CAP + 0.002, 0.003, 0.0015, 2).translate((RIM + CAP) / 2, 0, 0);
  const { position } = rib.attributes;
  for (let i = 0; i < position.count; i++) position.setY(i, position.getY(i) + height(MathUtils.clamp(position.getX(i), CAP, RIM)));
  rib.computeVertexNormals();
  const ribs = Array.from({ length: SPOKES }, (_, i) => at(new Mesh(rib, material), 0, 0, 0, 0, (i / SPOKES) * Math.PI * 2));
  return [...ribs, at(new Mesh(new TorusGeometry(0.124, 0.0009, 4, 72), material), 0, height(0.124), 0, Math.PI / 2)];
}

/** One twisted blade. The edge that goes first lies further back, so it pushes the air forward. */
const blade = (angle: number, from: number, to: number, wide: number, deep: number, material: Material) =>
  sheet(5, 5, material, (u, v) => {
    const radius = MathUtils.lerp(from, to, v), across = (u - 0.5) * (1 - 0.22 * v ** 9); // the corners at the tip are round
    const turn = angle + across * wide + v * 0.12;
    return [radius * Math.cos(turn), -across * deep + 0.004 * Math.sin(u * Math.PI), -radius * Math.sin(turn)];
  });

export function createFan(): Item {
  const white = paint("#f3f2ee", 0.48), metal = paint("#b9bbbd", 0.3, 0.85);
  const grey = paint("#c3c7c9", 0.6, 0, { side: DoubleSide }); // darker than the real blades: nothing here shades them inside the head
  const haze = paint("#c9cdcf", 0.8, 0, { transparent: true, forceSinglePass: true, opacity: 0, depthWrite: false, side: DoubleSide });

  const stand = join([
    turned([[0, 0.002], [0.158, 0.002], [0.158, 0.002], [0.1635, 0.005], [0.165, 0.009], [0.165, 0.017], [0.1635, 0.021], [0.159, 0.0235], [0.153, 0.024], [0, 0.024]], white),
    at(rod(0.019, 0.37, white, 0.019, 32), 0, 0.209, BEHIND),
    at(rod(0.0186, 0.002, metal, 0.0186, 32), 0, 0.395, BEHIND), // the pole is in two parts
    at(turned([[0.019, 0.396], [0.019, COLUMN - 0.002], [0.019, COLUMN - 0.002], [0.0175, COLUMN], [0.0175, COLUMN], [0, COLUMN]], white, 32), 0, 0, BEHIND),
    at(rod(0.009, 0.05, metal, 0.009, 24), 0, COLUMN + 0.02, BEHIND),
  ]);
  const light = at(new Mesh(new RingGeometry(0, 0.0022, 16), new MeshBasicMaterial({ color: "#d9f3ff" })), 0, 0.013, 0.1652);

  const shell = join([
    turned([ // the plain ring around the head
      [0.1665, -0.019], [0.1695, -0.019], [0.171, -0.0175], [RADIUS, -0.015], [RADIUS, 0.0165], [0.171, 0.0185], [0.1695, 0.0195], [0.168, 0.0195], [0.1665, 0.0185],
      [0.1665, 0.0185], [0.1665, -0.019],
    ], white, 72),
    ...grille(front, white), ...grille(back, white),
    turned([[0, 0.039], [CAP, 0.039], [CAP, 0.039], [CAP, 0.0445], [CAP, 0.0445], [CAP - 0.001, 0.0455], [CAP - 0.001, 0.0455], [0, 0.0455]], white, 48),
    turned([ // the motor
      [0, -0.187], [0.032, -0.1862], [0.0395, -0.184], [0.043, -0.18], [0.044, -0.174], [0.0485, -0.043], [0.0485, -0.043], [0.052, -0.041], [0.052, -0.036],
      [0.052, -0.036], [0.03, -0.03], [0, -0.03],
    ], white, 40),
    // Its four buttons, in a row on top.
    ...[-0.158, -0.14, -0.122, -0.104].map((y) => at(block(0.01, 0.01, 0.002, white, 0.001, 1), 0, y, -0.0472 - (y + 0.08) * 0.034)),
  ]);
  const rotor = join([
    turned([[HUB, -0.018], [HUB, 0.014], [HUB - 0.003, 0.018], [0, 0.019]], grey, 32),
    turned([[HOOP, -0.013], [HOOP, 0.013]], grey, 56),
    ...Array.from({ length: 5 }, (_, i) => blade((i / 5) * Math.PI * 2, HUB - 0.001, HOOP, 0.85, 0.026, grey)),
    ...Array.from({ length: 7 }, (_, i) => blade((i / 7) * Math.PI * 2, HOOP, TIP, 0.42, 0.024, grey)),
  ]);
  const blur = at(new Mesh(new RingGeometry(HUB, TIP, 56), haze), 0, 0.012, 0, -Math.PI / 2);
  blur.visible = false;

  const neck = at(new Group(), 0, AXLE, BEHIND);
  neck.add(at(new Group().add(shell, rotor, blur), 0, 0, REACH, Math.PI / 2));
  const fan = new Group().add(stand, light, neck) as Item;

  let goal = 0, speed = 0, phase = 0, last: number | undefined;
  fan.userData.power = (on) => {
    light.visible = on;
    goal = on && !prefersReducedMotion() ? 1 : 0;
  };
  fan.userData.power(false);
  fan.userData.update = (seconds) => {
    const step = MathUtils.clamp(seconds - (last ?? seconds), 0, 0.1); // a tab that was hidden comes back without a jump
    last = seconds;
    speed += MathUtils.clamp(goal - speed, -step / SPOOL, step / SPOOL);
    rotor.rotation.y = (rotor.rotation.y + speed * SPIN * step) % (Math.PI * 2);
    phase = (phase + (speed * step) / PERIOD) % 1;
    neck.rotation.y = SWING * Math.sin(phase * Math.PI * 2);
    haze.opacity = speed * speed * 0.3;
    blur.visible = speed > 0;
  };
  return fan;
}
