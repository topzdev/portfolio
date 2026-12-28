import {
  AdditiveBlending, ExtrudeGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshPhysicalMaterial, Path, PlaneGeometry, Shape, SphereGeometry,
  MeshBasicMaterial, RepeatWrapping, Vector2, Vector3, type Material, type Object3D,
} from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { at, join, paint, picture, type Item } from "./kit";
import { rod, strut } from "./room";

/* An Insta360 Ace Pro 2 on a tall floor tripod. The camera and its mount are built in millimetres, the tripod in metres. */

const { PI, cos, sin } = Math;
const LENS_HEIGHT = 1.32;
/** In the camera's own millimetres: x and y from the middle of its 71.9 x 52.2 mm front, z from the middle of its 38 mm depth. */
const LENS = { x: 18.3, y: 8.9 }, FRONT = 12, FACE = 16.5, MIDDLE = 97.1; // MIDDLE is how high that point sits over the mount's foot
/** The band under the lens and the screen: its width, height and middle. */
const BAND = { width: 67, height: 11.8, y: -17.1 };
/** What the flip screen turns about, along the top of the back: half a turn stands it over the camera, facing the way the lens does. */
const HINGE = { y: 21.3, z: -18.6 };

type Corner = [x: number, y: number, radius: number];

/** An outline with rounded corners. */
function outline<T extends Path>(corners: Corner[], path: T): T {
  corners.forEach(([x, y, radius], i) => {
    const corner = new Vector2(x, y);
    const toward = ([a, b]: Corner) => corner.clone().add(new Vector2(a - x, b - y).setLength(radius));
    const from = toward(corners.at(i - 1)!), to = toward(corners[(i + 1) % corners.length]);
    if (i) path.lineTo(from.x, from.y);
    else path.moveTo(from.x, from.y);
    path.quadraticCurveTo(x, y, to.x, to.y);
  });
  path.closePath();
  return path;
}

const box = (width: number, height: number, radius: number): Corner[] =>
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => [(x * width) / 2, (y * height) / 2, radius]);

/** A square with its corners cut off, like the lens guard. It runs counterclockwise, as a hole has to. */
const cut = (size: number, corner: number, radius: number): Corner[] => {
  const h = size / 2, c = h - corner;
  return [[-c, h], [-h, c], [-h, -c], [-c, -h], [c, -h], [h, -c], [h, c], [c, h]].map(([x, y]) => [x, y, radius]);
};

/** A plate with rounded edges. Its front is at z=0 and it runs back to -depth. */
function plate(corners: Corner[], depth: number, bevel: number, material: Material, hole?: Path) {
  const shape = outline(corners, new Shape());
  if (hole) shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: corners.length > 20 ? 1 : 7,
  });
  geometry.translate(0, 0, bevel - depth);
  const smooth = toCreasedNormals(geometry, 0.8);
  // Keep the flat faces truly flat, or the rounded edge would shade across them.
  const { position, normal } = smooth.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => position.getZ(i + k));
    if (Math.max(a, b, c) - Math.min(a, b, c) < 1e-5) for (let k = i; k < i + 3; k++) normal.setXYZ(k, 0, 0, a > -depth / 2 ? 1 : -1);
  }
  return new Mesh(smooth, material);
}

/** A turned part. The profile is [radius, height]. */
const turned = (profile: number[][], material: Material, segments = 36) =>
  new Mesh(toCreasedNormals(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments), 0.5), material);

/** A thumb wheel with a ribbed edge. */
const wheel = (radius: number, teeth: number, depth: number, material: Material) =>
  plate(Array.from({ length: teeth * 2 }, (_, i): Corner => {
    const angle = (-i / teeth) * PI, r = radius - (i % 2) * radius * 0.09;
    return [cos(angle) * r, sin(angle) * r, 0.25];
  }), depth, 0.4, material);

/** Marks on a clear sheet that lies just off the surface. The pen draws in millimetres from the middle, y down. */
function print(width: number, height: number, sharp: number, draw: (pen: CanvasRenderingContext2D) => void) {
  const map = picture(Math.round(width * sharp), Math.round(height * sharp), (pen, w, h) => {
    pen.translate(w / 2, h / 2);
    pen.scale(sharp, sharp);
    draw(pen);
  });
  return new Mesh(new PlaneGeometry(width, height), new MeshPhysicalMaterial({ map, roughness: 0.6, specularIntensity: 0.2, transparent: true, depthWrite: false }));
}

/* ---------- drawings ---------- */

const GRILLE: Corner[] = [[1.6, -11.2, 1.4], [33.5, -11.2, 2], [33.5, -17, 3], [30.5, -23, 4], [13.5, -23, 3]];

function label(pen: CanvasRenderingContext2D) {
  const tag = (x: number, width: number, height: number, color: string) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, -height / 2, width, height, height * 0.25);
    pen.fill();
  };
  const write = (text: string, x: number, width: number) => pen.fillText(text, x, 0.1, width);
  tag(-31.2, 25, 4.1, "#3a3a3d");
  tag(-31.05, 24.7, 3.8, "#252528");
  tag(-18.4, 9, 2.8, "#0c0c0d");
  tag(-18.4, 4.8, 2.8, "#b5150b");
  pen.fillStyle = "#f2f2f2";
  pen.textBaseline = "middle";
  pen.font = "600 2.5px 'Segoe UI', Arial, sans-serif";
  write("Insta360", -30.1, 10.6);
  write("Ace", -18, 4);
  write("Pro", -13.2, 3.5);
  write("2", -8.4, 1.6);
}

function holes(pen: CanvasRenderingContext2D) {
  // Keeps every hole inside the plate.
  const inside = outline(GRILLE, new Shape()).getPoints(6);
  pen.save();
  pen.beginPath();
  for (const { x, y } of inside) pen.lineTo(x, BAND.y - y);
  pen.clip();
  pen.fillStyle = "#020202";
  for (let row = -6; row <= 6; row++) for (let i = 0; i < 40; i++) {
    pen.beginPath();
    pen.arc(1 + i * 1.02 + (row % 2) * 0.51, row * 0.89, 0.33, 0, 7);
    pen.fill();
  }
  pen.restore();
}

/** The small front screen: the battery and what it records. */
const readout = () =>
  picture(256, 320, (pen, w, h) => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = pen.strokeStyle = "#a9c4d6";
    pen.lineWidth = 4;
    pen.strokeRect(150, 46, 46, 22);
    pen.fillRect(199, 52, 5, 10);
    pen.fillRect(155, 51, 27, 12);
    pen.font = "600 24px 'Segoe UI', Arial, sans-serif";
    pen.fillText("72%", 54, 66);
    pen.font = "600 74px 'Segoe UI', Arial, sans-serif";
    pen.fillText("4K", 50, 178);
    pen.font = "400 26px 'Segoe UI', Arial, sans-serif";
    pen.fillText("60 · 16:9", 54, 220);
  });

/** The lettering around the lens. */
function lettering(pen: CanvasRenderingContext2D) {
  /** `way` is 1 with the clock and -1 against it, so both sides read downwards. */
  const around = (text: string, way: number) => {
    const widths = [...text].map((letter) => pen.measureText(letter).width + 0.35);
    let along = -widths.reduce((sum, width) => sum + width, 0) / 2;
    [...text].forEach((letter, i) => {
      pen.save();
      pen.rotate(way * (PI / 2 + (along + widths[i] / 2) / 12.6));
      pen.translate(0, -12.6);
      if (way < 0) pen.rotate(PI);
      pen.fillText(letter, 0, 0);
      pen.restore();
      along += widths[i];
    });
  };
  pen.fillStyle = "#8f8f92";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = "500 1.35px 'Segoe UI', Arial, sans-serif";
  around("SUPER-SUMMARIT-A 1:2.6/13 ASPH.", -1);
  around("LEICA", 1);
}

/* ---------- camera ---------- */

function camera() {
  const grain = picture(128, 128, (pen, w, h) => {
    pen.fillStyle = "#808080";
    pen.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      pen.fillStyle = i % 2 ? "rgba(255,255,255,.25)" : "rgba(0,0,0,.25)";
      pen.fillRect((i * 73.7) % w, (i * i * 0.371) % h, 2, 2);
    }
  });
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.repeat.setScalar(1 / 9); // the plates' texture runs in millimetres
  const shell = paint("#121213", 0.66, 0, { bumpMap: grain, bumpScale: 0.25 }), trim = paint("#1f1f22", 0.52, 0.15), dark = paint("#09090a", 0.4);
  const metal = paint("#59595b", 0.42, 0.75), red = paint("#ab1409", 0.45);
  const gloss = new MeshPhysicalMaterial({ color: "#050506", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  const display = new MeshPhysicalMaterial({ color: "#050506", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: "#ffffff", emissiveIntensity: 0.8, emissiveMap: readout() });
  // Only adds its reflections, so the rings inside the lens stay visible.
  const glass = new MeshPhysicalMaterial({
    color: "#000000", roughness: 0.05, specularIntensity: 0.6, iridescence: 0.7, iridescenceIOR: 1.5, iridescenceThicknessMinimum: 100, iridescenceThicknessMaximum: 330,
    transparent: true, blending: AdditiveBlending, depthWrite: false,
  });

  const parts: Object3D[] = [];
  /** Places a part from the middle of the camera. */
  const put = (part: Object3D, x: number, y: number, z: number, turnX = 0, turnY = 0, turnZ = 0) => void parts.push(at(part, x, MIDDLE + y, z, turnX, turnY, turnZ));
  const round = (radius: number) => new Path().absarc(0, 0, radius, 0, PI * 2);

  // Body, and behind it the flip screen with its hinge.
  put(plate(box(71.9, 51.1, 10), 25, 2, shell), 0, -0.55, FRONT);
  put(plate(box(69, 48, 8), 3, 0.2, dark), 0, -0.55, -11.5);
  put(plate([[-35.95, 25, 5.7], [35.95, 25, 5.7], [35.95, 17.7, 1.5], [-35.95, 17.7, 1.5]], 4.6, 1, shell), 0, 0, -13.6);
  put(plate(box(43, 7, 0.8), 5, 0.6, trim), 0, 21, -13.9);
  // What the flipped screen shows: the page draws into `view`, and the mark goes over it. Upright once the screen is up.
  const view = new MeshBasicMaterial({ visible: false });
  const [rec, liveMark] = ["REC", "LIVE"].map((word) => picture(512, 288, (pen) => {
    pen.fillStyle = "#ff3b30";
    pen.beginPath();
    pen.arc(38, 40, 13, 0, PI * 2);
    pen.fill();
    pen.fillStyle = "#fff";
    pen.font = "700 34px 'Segoe UI', Arial, sans-serif";
    pen.textBaseline = "middle";
    pen.fillText(word, 60, 42);
  }));
  const mark = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, visible: false, map: rec });
  const flap = join([
    at(new Mesh(new PlaneGeometry(64, 36), view), 0, -4.4 - HINGE.y, -19.1 - HINGE.z, PI),
    at(new Mesh(new PlaneGeometry(64, 36), mark), 0, -4.4 - HINGE.y, -19.2 - HINGE.z, PI),
    at(plate([[-35.95, 17.2, 2], [35.95, 17.2, 2], [35.95, -26.1, 9], [-35.95, -26.1, 9]], 5, 1.2, shell), 0, -HINGE.y, -13.6 - HINGE.z),
    at(plate(box(67, 38.5, 5), 1, 0.3, gloss), 0, -4.4 - HINGE.y, -19 - HINGE.z, 0, PI),
  ]);

  // Front screen with the light under it.
  const screen = plate([
    [-11.4, 13.9, 3], [11.4, 13.9, 3], [11.4, -11.6, 1.6], [8.9, -13.9, 0.8], [7.6, -13.7, 0.5], [6.4, -11.9, 0.6],
    [-6.4, -11.9, 0.6], [-7.6, -13.7, 0.5], [-8.9, -13.9, 0.8], [-11.4, -11.6, 1.6],
  ], 1.2, 0.3, display);
  const { position, uv } = screen.geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 22.8 + 0.5, position.getY(i) / 27.8 + 0.5);
  put(screen, -18.9, 7.6, FRONT + 0.35);
  put(plate(box(12.4, 1.3, 0.6), 1, 0.2, paint("#02303a", 0.4, 0, { emissive: "#0fa5c4", emissiveIntensity: 0.8 })), -18.9, -5.5, FRONT + 0.3);

  // Lower band: the name at the left, the microphones' wind guard at the right.
  put(plate([[-33.5, -11.2, 3], [-1.6, -11.2, 2.5], [10.8, -23, 1.5], [-33.5, -23, 8]], 1.4, 0.35, trim), 0, 0, FRONT + 0.4);
  put(plate(GRILLE, 1.4, 0.5, dark), 0, 0, FRONT + 0.7);
  put(print(BAND.width, BAND.height, 30, (pen) => { label(pen); holes(pen); }), 0, BAND.y, FRONT + 0.8);

  // Lens: a raised guard with a red ring, and the glass with its rings inside.
  put(plate(cut(36, 7.5, 4), 4, 2, shell), LENS.x - 0.5, LENS.y - 1, FRONT + 2.2);
  put(plate(cut(34.4, 6.5, 4), 8, 0.4, shell, outline(cut(32, 5.8, 3.4), new Path())), LENS.x, LENS.y, 19);
  put(plate(cut(32.2, 5.8, 3.4), 2.4, 0.15, red, outline(cut(29.4, 5.2, 3), new Path())), LENS.x, LENS.y, 18.4);
  put(plate(cut(29.6, 5.2, 3), 1, 0.1, trim, round(11.6)), LENS.x, LENS.y, FACE);
  put(print(28, 28, 26, lettering), LENS.x, LENS.y, FACE + 0.1);
  put(turned([[2.6, -4], [3.4, -3.6], [4.9, -2.9], [5, -2.2], [6.3, -2.2], [6.5, -2.8], [9.4, -0.8], [9.9, 0.2], [10.3, 0.8], [11.4, 1], [11.9, 0.6], [11.9, -1]].reverse(), dark), LENS.x, LENS.y, FACE, PI / 2);
  put(turned([[5.05, -2.5], [5.05, -2.05], [4.75, -2.05], [4.75, -2.5]], metal), LENS.x, LENS.y, FACE, PI / 2);
  /** A shallow glass dome: its rim and how far it stands out. */
  const dome = (rim: number, rise: number, material: Material) => {
    const radius = (rim * rim + rise * rise) / (2 * rise);
    const cap = new Mesh(new SphereGeometry(radius, 36, 6, 0, PI * 2, 0, Math.asin(rim / radius)), material);
    cap.geometry.translate(0, rise - radius, 0);
    return cap;
  };
  put(dome(3.6, 1.2, gloss), LENS.x, LENS.y, FACE - 3.5, PI / 2);
  put(dome(3.6, 1.3, glass), LENS.x, LENS.y, FACE - 3.5, PI / 2);
  put(dome(10.1, 2, glass), LENS.x, LENS.y, FACE + 0.3, PI / 2);

  // Record button on top, power button and doors on the sides.
  put(turned([[7.4, -1], [7.4, 0.3], [7, 0.6], [6.5, 0.6], [6.4, 0.2]], trim), -18.5, 25, 0);
  put(turned([[6.2, -1], [6.2, 0.9], [5.7, 1.3], [0, 1]], dark), -18.5, 25, 0);
  put(plate(box(9.5, 12.5, 2.6), 1.4, 0.4, trim), 36.2, 11, 1, 0, PI / 2);
  put(plate(box(6.5, 9.5, 2), 1.2, 0.4, dark), 36.6, 11, 1, 0, PI / 2);
  put(plate(box(14, 21, 2), 1.2, 0.3, trim), 36.1, -9.5, 0, 0, PI / 2);
  put(plate(box(19, 40, 3), 1.2, 0.3, trim), -36.1, -1, 0, 0, -PI / 2);
  for (const side of [-1, 1]) put(plate(box(3, 8, 1.4), 1.4, 0.4, dark), side * 36.4, -13, -16, 0, (side * PI) / 2);

  // Quick-release plate, then two prongs between three on a small ball head. Heights from the mount's foot.
  const low = (part: Object3D, x: number, y: number, z: number, turnX = 0, turnY = 0, turnZ = 0) => put(part, x, y - MIDDLE, z, turnX, turnY, turnZ);
  low(plate([[-21, 5.5, 0.6], [21, 5.5, 0.6], [21, -1, 2], [17, -5, 1.5], [-17, -5, 1.5], [-21, -1, 2]], 30, 0.7, metal), 0, 65.6, 12);
  low(plate(box(8, 1.9, 0.9), 0.6, 0.2, dark), 0, 68, 12.3);
  for (const side of [-1, 1]) {
    low(plate(box(16, 5.5, 1.5), 3, 0.6, dark), side * 23, 67, -3, 0, (side * PI) / 2);
    low(plate([[-6, 7, 5], [6, 7, 5], [6, -11, 0.5], [-6, -11, 0.5]], 3, 0.4, dark), side * 3.2 + 1.5, 50, -3, 0, PI / 2, PI);
  }
  for (const x of [-6.4, 0, 6.4]) low(plate([[-6, 6.5, 5], [6, 6.5, 5], [6, -11, 0.5], [-6, -11, 0.5]], 3, 0.4, trim), x + 1.5, 50, -3, 0, PI / 2);
  low(rod(2.4, 22, metal), 1, 50, -3, 0, 0, PI / 2);
  low(wheel(7, 14, 6, dark), 17, 50, -3, 0, PI / 2);
  low(turned([[0, 41], [10.5, 41], [11, 40.4], [11, 37.4], [10.5, 37], [4, 36.4], [4, 26]].reverse(), trim), 0, 0, -3);
  low(new Mesh(new SphereGeometry(8.6, 24, 10), metal), 0, 24.5, -3);
  low(turned([[13, 0], [13, 3], [12, 3.6], [12, 20], [11, 24], [8.4, 26.4], [8, 26]], dark), 0, 0, -3);
  low(rod(3, 10, metal), -15, 12, -3, 0, 0, PI / 2);
  low(wheel(6.5, 12, 7, dark), -18, 12, -3, 0, -PI / 2);

  const whole = join(parts);
  for (const { geometry } of whole.children as Mesh[]) geometry.translate(0, 0, 3).scale(0.001, 0.001, 0.001); // the mount stands on the pole
  for (const { geometry } of flap.children as Mesh[]) geometry.scale(0.001, 0.001, 0.001);
  whole.add(at(flap, 0, (MIDDLE + HINGE.y) / 1000, (HINGE.z + 3) / 1000));
  /** 0 has the screen folded on the back, 1 has it flipped up to the front. */
  whole.userData.flip = (open: number) => {
    flap.rotation.x = PI * open;
    view.visible = mark.visible = open > 0; // folded, it is off
  };
  whole.userData.view = view;
  /** The visitor's own picture is only shown, so it says so. Mine is being filmed. */
  whole.userData.theirs = (on: boolean) => { mark.map = on ? liveMark : rec; };
  return whole;
}

/* ---------- tripod ---------- */

/** `top` is where the camera's mount stands. */
function tripod(top: number) {
  const black = paint("#17171a", 0.45), rubber = paint("#3a3937", 0.85), red = paint("#c22a3c", 0.4);
  const parts: Object3D[] = [
    at(rod(0.019, 0.024, rubber, 0.016), 0, 0.196, 0), at(rod(0.0195, 0.014, red), 0, 0.216, 0), at(rod(0.015, 0.012, rubber, 0.012), 0, 0.229, 0),
    at(rod(0.006, 0.13, black), 0, 0.125, 0), at(rod(0.012, 0.014, rubber), 0, 0.068, 0),
    at(rod(0.015, 0.012, rubber, 0.017), 0, top - 0.006, 0),
  ];
  // The pole slides out in four steps, each thinner than the one below and held by a twist lock.
  const joints = [0.2, 0.47, 0.73, 0.98, top - 0.01], radii = [0.0125, 0.0105, 0.0087, 0.007];
  radii.forEach((radius, i) => {
    parts.push(at(rod(radius, joints[i + 1] - joints[i], black), 0, (joints[i] + joints[i + 1]) / 2, 0));
    if (i) parts.push(
      at(rod(radius + 0.0045, 0.03, rubber), 0, joints[i] - 0.008, 0), at(rod(radius + 0.0045, 0.006, black, radius + 0.001), 0, joints[i] + 0.01, 0),
    );
  });
  for (const turn of [15, 135, 255]) {
    const angle = MathUtils.degToRad(turn);
    const spot = (out: number, y: number) => new Vector3(sin(angle) * out, y, cos(angle) * out);
    parts.push(
      strut(spot(0.022, 0.19), spot(0.148, 0.013), rubber, 0.0095), strut(spot(0.012, 0.068), spot(0.086, 0.098), black, 0.003),
      strut(spot(0.141, 0.021), spot(0.156, 0.012), black, 0.0112),
    );
  }
  return join(parts);
}

/** `userData.camera` is the camera with its mount, for a closer look. */
export function createCamera(): Item {
  const item = new Group() as Item, top = LENS_HEIGHT - (MIDDLE + LENS.y) / 1000;
  const head = at(camera(), 0, top, 0);
  item.add(tripod(top), head);
  item.userData.camera = head;
  item.userData.flip = head.userData.flip;
  item.userData.view = head.userData.view;
  item.userData.theirs = head.userData.theirs;
  return item;
}
