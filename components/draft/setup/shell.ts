import {
  BoxGeometry, Color, Float32BufferAttribute, FrontSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3, type BufferGeometry,
  type MeshStandardMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { at, block, paint, picture } from "./kit";
import { BACK, DOOR, LEFT, noise, RIGHT, rod, ROOM_END as FAR, sheet } from "./room";

const { lerp, smoothstep } = MathUtils;

/* The sides of the bedroom that are only seen from inside. The walls in room.ts stop at SEAM; the real room is a bit higher. */
const SEAM = 2.5, HIGH = 2.72;
/** The concrete beam above the window: its room side and its underside, clear of the curtains. */
const BEAM = { side: -0.97, under: 2.37 };
const LAMP = { x: 0.3, z: 2.9, size: 0.18 };

/** Straight profiles far from the camera do without rounded edges. */
const box = (wide: number, high: number, deep: number, material: MeshStandardMaterial) => new Mesh(new BoxGeometry(wide, high, deep), material);

type Tone = (spot: Vector3) => Color;

/** Joins parts into one mesh in which every point has its own colour, so that one material does for many things. */
function tinted(material: MeshStandardMaterial, parts: [Mesh, Tone | string][]) {
  const spot = new Vector3();
  return new Mesh(mergeGeometries(parts.map(([part, tone]) => {
    part.updateMatrix();
    const shape = (part.geometry.index ? part.geometry.toNonIndexed() : part.geometry).applyMatrix4(part.matrix) as BufferGeometry;
    const plain = typeof tone === "string" ? new Color(tone) : undefined, colors: number[] = [];
    for (let i = 0; i < shape.attributes.position.count; i++) colors.push(...(plain ?? (tone as Tone)(spot.fromBufferAttribute(shape.attributes.position, i))).toArray());
    return shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
  })), material);
}

/** Things on a wall go when the camera is behind that wall, as the wall itself does. */
function hidden<T extends MeshStandardMaterial>(material: T) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec3 vSpot;\nvoid main() {")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `varying vec3 vSpot;\nvoid main() {
  if ((cameraPosition.x > ${RIGHT} && vSpot.x > ${RIGHT - 0.15}) || (cameraPosition.z > ${FAR} && vSpot.z > ${FAR - 0.05}) || (cameraPosition.y > ${HIGH} && vSpot.y > ${HIGH - 0.06})) discard;`)
      // Also what glows by itself keeps its colour.
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= vColor.rgb;");
  };
  return material;
}

/** Darker towards the corners of the room, as light gets there less. */
const corner = (gaps: number[]) => gaps.reduce((light, gap) => light * (1 - 0.13 * Math.exp(-gap / 0.22)), 1);
/** Grid lines close together at both ends, where the corners darken. */
const ends = (from: number, to: number, share: number) => lerp(from, to, lerp(share, smoothstep(share, 0, 1), 0.8));

function plaster() {
  const color = new Color(), mixed = [[0xd5, 0xec], [0xc8, 0xe2], [0xb4, 0xd2]]; // red, green and blue of its two colours
  // The same clouds as the wall below it, so they run on over the seam.
  const above: Tone = ({ x, y }) => {
    const across = (x - LEFT) / (RIGHT - LEFT) * 1024, down = (SEAM - y) / SEAM * 1024;
    const mix = noise(across / 260, down / 300) * 0.55 + noise(across / 60, down / 90) * 0.3 + noise(across / 7, down / 7) * 0.15;
    const [r, g, b] = mixed.map(([from, to]) => lerp(from, to, mix) / 255);
    return color.setRGB(r, g, b, SRGBColorSpace).multiplyScalar(1 - 0.12 * smoothstep(y, SEAM, HIGH));
  };
  const wall = (gaps: (spot: Vector3) => number[], bright = 1): Tone => (spot) => color.set("#dfd5c4").multiplyScalar(bright * corner(gaps(spot)));
  const material = paint("#ffffff", 0.93, 0, { vertexColors: true, shadowSide: FrontSide }); // the sun is outside: only the inside of a wall throws a shadow
  return tinted(material, [
    [sheet(150, 1, material, (u, v) => [lerp(BEAM.side, RIGHT, u), lerp(SEAM, HIGH, v), BACK]), above],
    [sheet(18, 10, material, (u, v) => [ends(RIGHT, LEFT, u), ends(0, HIGH, v), FAR]), wall(({ x, y }) => [RIGHT - x, x - LEFT, y, HIGH - y], 1.2)],
    [sheet(24, 1, material, (u, v) => [RIGHT, lerp(SEAM, HIGH, v), ends(BACK, FAR, u)]), wall(({ y, z }) => [z - BACK, FAR - z, HIGH - y])],
    [sheet(16, 2, material, (u, v) => [BEAM.side, lerp(BEAM.under, HIGH, v), ends(FAR, BACK, u)]), wall(({ y, z }) => [z - BACK, FAR - z, HIGH - y])],
  ]);
}

/** The ceiling, the underside of the beam and what is fixed to them. */
function overhead(material: MeshStandardMaterial) {
  const color = new Color();
  const white = (gaps: (spot: Vector3) => number[]): Tone => (spot) => color.set("#e9e2d6").multiplyScalar(corner(gaps(spot)));
  const flat = (columns: number, rows: number, from: number, to: number, y: number) =>
    sheet(columns, rows, material, (u, v) => [ends(from, to, u), y, ends(BACK, FAR, v)]);
  const { x, z, size } = LAMP;
  const disc = (radius: number, high: number, top: number, drop: number, right: number, deep: number) => at(rod(radius, high, material, top, 24), right, HIGH - drop - high / 2, deep);
  return tinted(material, [
    [flat(14, 18, BEAM.side, RIGHT, HIGH), white((p) => [p.x - BEAM.side, RIGHT - p.x, p.z - BACK, FAR - p.z])],
    [flat(1, 8, LEFT, BEAM.side, BEAM.under), white((p) => [p.x - LEFT, p.z - BACK, FAR - p.z])],
    ...[-1, 1].flatMap((side): [Mesh, string][] => [
      [at(box(size + 0.024, 0.014, 0.012, material), x, HIGH - 0.006, z + side * (size / 2 + 0.006)), "#f6f3ec"],
      [at(box(0.012, 0.014, size, material), x + side * (size / 2 + 0.006), HIGH - 0.006, z), "#f6f3ec"],
    ]),
    // The smoke detector: a foot, a dark gap that lets the smoke in, and its cap.
    [disc(0.05, 0.01, 0.052, 0, x + 0.36, z + 0.18), "#f1ede4"],
    [disc(0.036, 0.008, 0.036, 0.01, x + 0.36, z + 0.18), "#77736c"],
    [disc(0.03, 0.018, 0.043, 0.018, x + 0.36, z + 0.18), "#f1ede4"],
    [disc(0.043, 0.005, 0.046, 0, x - 0.5, z - 0.35), "#ded7ca"],
  ]);
}

/** The glass door, the skirting and the light switch. */
function fittings(material: MeshStandardMaterial) {
  const { near, far, top } = DOOR, middle = (near + far) / 2, white = "#e6e5e0", parts: [Mesh, Tone | string][] = [];
  const bar = (x: number, y: number, z: number, deep: number, high: number, wide: number, color = white) => parts.push([at(box(deep, high, wide, material), x, y, z), color]);
  // The frame on the wall, and its lower rail on the floor.
  bar(RIGHT - 0.035, top - 0.025, middle, 0.07, 0.05, far - near);
  bar(RIGHT - 0.035, 0.015, middle, 0.07, 0.03, far - near);
  for (const z of [near + 0.02, far - 0.02]) bar(RIGHT - 0.035, top / 2, z, 0.07, top, 0.04);
  // Two panels; the near one runs in front of the other.
  const color = new Color(), foot = new Color("#2e3133"), head = new Color("#51565a");
  for (const [from, to, x] of [[near + 0.04, middle + 0.035, RIGHT - 0.05], [middle - 0.035, far - 0.04, RIGHT - 0.022]]) {
    for (const z of [from + 0.035, to - 0.035]) bar(x, top / 2, z, 0.026, top - 0.08, 0.07);
    bar(x, 0.075, (from + to) / 2, 0.026, 0.09, to - from - 0.13);
    bar(x, top - 0.08, (from + to) / 2, 0.026, 0.07, to - from - 0.13);
    parts.push([sheet(1, 8, material, (u, v) => [x, lerp(0.1, top - 0.1, v), lerp(from + 0.06, to - 0.06, u)]), ({ y, z }) => color.lerpColors(foot, head, smoothstep(y, 0, top) * 0.8 + (z - from) * 0.2)]);
  }
  bar(RIGHT - 0.064, 1.02, near + 0.075, 0.004, 0.17, 0.03, "#c4c3be");
  bar(RIGHT - 0.0655, 1.02, near + 0.075, 0.003, 0.145, 0.016, "#77787a");

  const profile = [[0.012, 0], [0.012, 0.075], [0.012, 0.075], [0.009, 0.086], [0.003, 0.09], [0, 0.09]]; // as along the other walls
  const skirt = (place: (along: number, out: number) => [number, number]) => parts.push([sheet(1, profile.length - 1, material, (u, v) => {
    const [out, y] = profile[Math.round(v * (profile.length - 1))], [x, z] = place(u, out);
    return [x, y, z];
  }), "#7c4b3d"]);
  skirt((u, out) => [lerp(RIGHT, LEFT, u), FAR - out]);

  const cream = "#eee3c8";
  parts.push([at(block(0.076, 0.12, 0.008, material, 0.003, 1), 1.1, 1.25, FAR - 0.004), cream]);
  for (const side of [-1, 1]) {
    parts.push([at(block(0.031, 0.047, 0.003, material, 0.001, 1), 1.1, 1.25 + side * 0.0255, FAR - 0.0085), "#a89f8a"]);
    parts.push([at(block(0.028, 0.044, 0.006, material, 0.002, 1), 1.1, 1.25 + side * 0.0255, FAR - 0.0095, side * 0.05), cream]);
  }
  return tinted(material, parts);
}

/** The bare curtain rod above the door. */
function rail() {
  const steel = hidden(paint("#b9b2a8", 0.28, 0.9, { vertexColors: true })), x = RIGHT - 0.075, y = 2.29, from = DOOR.near - 0.12, to = DOOR.far + 0.12;
  return tinted(steel, [
    at(rod(0.01, to - from, steel, 0.01, 12), x, y, (from + to) / 2, Math.PI / 2),
    ...[from, to].map((z) => at(new Mesh(new SphereGeometry(0.023, 14, 10), steel), x, y, z)),
    ...[from + 0.09, to - 0.09].flatMap((z) => [
      at(rod(0.006, 0.075, steel, 0.006, 8), RIGHT - 0.0375, y - 0.012, z, 0, 0, Math.PI / 2),
      at(rod(0.02, 0.006, steel, 0.02, 14), RIGHT - 0.003, y - 0.012, z, 0, 0, Math.PI / 2),
    ]),
  ].map((part): [Mesh, string] => [part, "#ffffff"]));
}

/** The far and the right wall, the ceiling, and everything on them. `night(true)` turns the ceiling lamp off. */
export function createShell() {
  const roof = hidden(paint("#ffffff", 0.93, 0, { vertexColors: true, shadowSide: FrontSide, emissive: "#fff3e2" }));
  const panel = new MeshBasicMaterial({ toneMapped: false });
  const { x, z, size } = LAMP;
  // The lamp lights the ceiling around it a little. This is a picture: one more real light would make every shader compile again.
  const halo = at(new Mesh(new PlaneGeometry(1.5, 1.5), new MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    map: picture(128, 128, (pen, w) => {
      const shine = pen.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      for (const [stop, strength] of [[0, 0.75], [0.12, 0.55], [0.3, 0.26], [0.6, 0.07], [1, 0]]) shine.addColorStop(stop, `rgba(255,246,228,${strength})`);
      pen.fillStyle = shine;
      pen.fillRect(0, 0, w, w);
    }),
  })), x, HIGH - 0.002, z, Math.PI / 2);
  const shell = new Group().add(
    plaster(), overhead(roof), fittings(hidden(paint("#ffffff", 0.45, 0, { vertexColors: true, shadowSide: FrontSide }))), rail(),
    at(new Mesh(new PlaneGeometry(size, size), panel), x, HIGH - 0.005, z, Math.PI / 2), halo,
  );
  const night = (dark: boolean) => {
    // A ceiling only gets light thrown back by the brown floor, so it gives some of its own.
    roof.emissiveIntensity = dark ? 0.012 : 0.42;
    panel.color.set(dark ? "#8f897e" : "#fff6e6");
    halo.visible = !dark;
  };
  night(false);
  return Object.assign(shell, { userData: { night } });
}
