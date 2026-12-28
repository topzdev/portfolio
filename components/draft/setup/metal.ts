import { CatmullRomCurve3, ExtrudeGeometry, LatheGeometry, Mesh, Shape, TubeGeometry, Vector2, Vector3, type Material } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

/* Shapes that the monitors and their arms are made of. */

/** A turned part standing on its axis, y, centred on the origin. */
export const tube = (radius: number, height: number, material: Material) => {
  const half = height / 2, bevel = 0.0015;
  const rim = [[radius - bevel, -half], [radius, bevel - half], [radius, half - bevel], [radius - bevel, half]];
  // Doubled corner points keep the edges of the turned part crisp.
  const profile = [[0, -half], ...rim.flatMap((point) => [point, point]), [0, half]].map(([x, y]) => new Vector2(x, y));
  return new Mesh(new LatheGeometry(profile, 32), material);
};

/** A cable along the points, or a bent rod. */
export const cable = (points: number[][], radius: number, material: Material) =>
  new Mesh(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), 48, radius, 8), material);

/** Draws a side view and gives it thickness with soft edges. */
export function slab(points: number[][], thickness: number, bevel: number, material: Material) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const solid = new ExtrudeGeometry(shape, { depth: thickness - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3 });
  return new Mesh(toCreasedNormals(solid.translate(0, 0, bevel - thickness / 2), 0.6), material);
}
