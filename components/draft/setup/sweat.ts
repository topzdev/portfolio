import { Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, MeshStandardMaterial, Quaternion, Vector2, Vector3 } from "three";
import { prefersReducedMotion } from "@/lib/utils";

type Spot = [x: number, y: number, z: number];
/** Where a drop swells, and where it lets go. */
export type Slide = [from: Spot, to: Spot];

/** 1 high, round below and pointed above, around the middle of the round part. */
const drop = () => new LatheGeometry([...Array.from({ length: 8 }, (_, i) => new Vector2(Math.sin(i * 0.27) * 0.32, -Math.cos(i * 0.27) * 0.32)), new Vector2(0.2, 0.29), new Vector2(0.08, 0.5), new Vector2(0, 0.68)], 14);

let shared: [LatheGeometry, MeshStandardMaterial] | undefined; // by everyone who sweats, made for the first one

/** Cartoon sweat: at each spot a drop swells, slides and falls off, one after another. All in one draw call. */
export function createSweat(slides: Slide[], size: number) {
  const drops = new InstancedMesh(...(shared ??= [drop(), new MeshStandardMaterial({ color: "#55bdf7", roughness: 0.06, emissive: "#1f8fdc", emissiveIntensity: 0.35 })]), slides.length);
  drops.frustumCulled = false; // its bounds are only worked out once, and the drops move
  drops.raycast = () => {};
  const still = prefersReducedMotion();
  const ways = slides.map(([from, to]) => {
    const [start, end] = [new Vector3(...from), new Vector3(...to)];
    return { start, end, turn: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), start.clone().sub(end).normalize()) }; // its tip points back
  });
  const [spot, scale, matrix] = [new Vector3(), new Vector3(), new Matrix4()];
  /** `amount` goes from 0, no drops, to 1. */
  const update = (time: number, amount: number) => {
    drops.visible = amount > 0;
    ways.forEach(({ start, end, turn }, i) => {
      const age = still ? 0.4 + (0.3 * i) / ways.length : (time / 3.2 + i * 0.382) % 1;
      const slid = MathUtils.clamp((age - 0.35) / 0.45, 0, 1);
      const fallen = MathUtils.clamp((age - 0.8) / 0.2, 0, 1);
      spot.lerpVectors(start, end, slid * slid).y -= fallen * fallen * size * 2.5;
      scale.setScalar(size * amount * MathUtils.smoothstep(age, 0, 0.3) * (1 - MathUtils.smoothstep(fallen, 0.5, 1)));
      drops.setMatrixAt(i, matrix.compose(spot, turn, scale));
    });
    drops.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return Object.assign(new Group().add(drops), { update });
}
