import {
  BufferGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type Material, type MeshStandardMaterialParameters, type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/* 1 unit is 1 metre, y is up, and +z points from the wall to the chair.
   Every item stands on y=0 with the middle of its foot at the origin and its front facing +z. */

/** An item. `update` moves its own parts and `power` switches its lights and screens; only items that need them have them. */
export type Item = Group & { userData: { update?: (seconds: number) => void; power?: (on: boolean) => void; dance?: (on: boolean) => void } };

export const paint = (color: string, roughness = 0.6, metalness = 0, more: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, roughness, metalness, ...more });

/** A box with rounded edges, centred on the origin. */
export const block = (width: number, height: number, depth: number, material: Material, radius = 0.002, segments = 2) =>
  new Mesh(new RoundedBoxGeometry(width, height, depth, segments, Math.min(radius, width / 2.01, height / 2.01, depth / 2.01)), material);

/** Puts a part in place and returns it. */
export function at<T extends Object3D>(part: T, x: number, y: number, z: number, turnX = 0, turnY = 0, turnZ = 0): T {
  part.position.set(x, y, z);
  part.rotation.set(turnX, turnY, turnZ);
  return part;
}

/** A picture drawn in code. */
export function picture(width: number, height: number, draw: (pen: CanvasRenderingContext2D, width: number, height: number) => void) {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  const pen = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.userData.redraw = () => {
    pen.restore(); // back to a clean pen here and not after drawing: a picture that loads later still needs the scale
    pen.save();
    draw(pen, width, height);
    texture.needsUpdate = true;
  };
  texture.userData.redraw();
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const manila = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Manila", hour12: true, hour: "numeric", minute: "2-digit", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit",
});
/** The time now where the desk is, for every clock on it: `time` is "3:05". */
export const deskTime = () => {
  const now = Object.fromEntries(manila.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return { ...now, time: `${now.hour}:${now.minute}` } as Record<"hour" | "minute" | "time" | "dayPeriod" | "weekday" | "year" | "month" | "day", string>;
};

/** Joins all parts that share a material into one mesh, so the whole desk stays quick to draw. Keep moving parts out of it. */
export function join(parts: Object3D[]): Group {
  const holder = new Group();
  holder.add(...parts);
  holder.updateMatrixWorld(true);
  const byMaterial = new Map<Material, BufferGeometry[]>();
  holder.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const shape = (part.geometry.index ? part.geometry.toNonIndexed()
      // Not clone(): it first builds a whole default shape of the same class, then overwrites it.
      : new BufferGeometry().copy(part.geometry)) as BufferGeometry;
    for (const name of Object.keys(shape.attributes)) if (!["position", "normal", "uv"].includes(name)) shape.deleteAttribute(name);
    shape.applyMatrix4(part.matrixWorld);
    part.geometry.dispose();
    byMaterial.set(part.material, [...(byMaterial.get(part.material) ?? []), shape]);
  });
  const joined = new Group();
  for (const [material, shapes] of byMaterial) joined.add(new Mesh(mergeGeometries(shapes), material));
  return joined;
}
