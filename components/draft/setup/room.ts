import {
  Box3, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, FrontSide, Group,
  InstancedMesh, MathUtils, Mesh, MeshPhysicalMaterial, NoColorSpace, Object3D, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry, TubeGeometry,
  Vector2, Vector3, type CanvasTexture, type Material,
} from "three";
import { at, block, join, paint, picture, type Item } from "./kit";
import { dice, mixed, noise, pixels, RECIPES, TILE, TOP, type Painting } from "./roomPixels";

const { lerp } = MathUtils;

export { dice, noise };

/* Painted ahead by a worker, or here when first asked for. */
const ahead = new Map<Painting, Uint8ClampedArray<ArrayBuffer>>();

/** Starts painting the big textures in a worker. It always settles: what did not arrive is painted on the page. */
export function paintAhead() {
  return new Promise<void>((done) => {
    let worker: Worker | undefined;
    let late: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(late);
      worker?.terminate();
      done();
    };
    try {
      worker = new Worker(new URL("./roomPaint.worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<[Painting, Uint8ClampedArray<ArrayBuffer>][]>) => {
        for (const [name, painted] of data) ahead.set(name, painted);
        settle();
      };
      worker.onerror = worker.onmessageerror = settle;
      late = setTimeout(settle, 8000);
    } catch {
      settle();
    }
  });
}

export const forgetPaintings = () => ahead.clear();

/** Fills a picture with one of the big textures. */
function lay(pen: CanvasRenderingContext2D, name: Painting) {
  let data = ahead.get(name);
  if (!data) ahead.set(name, (data = pixels(name)));
  const [width, height] = RECIPES[name];
  pen.putImageData(new ImageData(data, width, height), 0, 0);
}

function tiled(texture: CanvasTexture, across = 1, up = 1) {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(across, up);
  return texture;
}

/** Height or roughness picture: plain numbers, not colours. */
export function relief(size: number, across: number, up: number, amount: "bumps" | ((x: number, y: number) => number)) {
  const texture = tiled(picture(size, size, (pen, w, h) => {
    if (typeof amount === "string") lay(pen, amount);
    else pen.putImageData(new ImageData(mixed(w, h, "#000000", "#ffffff", amount), w, h), 0, 0);
  }), across, up);
  texture.colorSpace = NoColorSpace;
  return texture;
}

/** Lays a texture over a shape by its position in metres instead of once per face. */
export function laid<T extends Mesh>(mesh: T, uv: (point: Vector3, normal: Vector3) => [number, number]) {
  const { position, normal } = mesh.geometry.attributes;
  const point = new Vector3(), facing = new Vector3(), values: number[] = [];
  for (let i = 0; i < position.count; i++) values.push(...uv(point.fromBufferAttribute(position, i), facing.fromBufferAttribute(normal, i)));
  mesh.geometry.setAttribute("uv", new Float32BufferAttribute(values, 2));
  return mesh;
}

/** A one-sided surface through a grid of points; it faces the side where u runs right and v runs up. */
export function sheet(columns: number, rows: number, material: Material, point: (u: number, v: number) => [number, number, number]) {
  const places: number[] = [], uvs: number[] = [], corners: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    places.push(...point(i / columns, j / rows));
    uvs.push(i / columns, j / rows);
    if (i < columns && j < rows) {
      const a = j * (columns + 1) + i, c = a + columns + 1;
      corners.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(places, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  shape.setIndex(corners);
  shape.computeVertexNormals();
  return new Mesh(shape, material);
}

export const rod = (radius: number, length: number, material: Material, top = radius, sides = 20) => new Mesh(new CylinderGeometry(top, radius, length, sides), material);

/** A round bar between two points. */
export function strut(from: Vector3, to: Vector3, material: Material, radius: number, flat = 1) {
  const bar = new Mesh(new CapsuleGeometry(radius, from.distanceTo(to), 4, 12), material);
  bar.scale.z = flat;
  bar.position.lerpVectors(from, to, 0.5);
  bar.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return bar;
}

const WALL_END = 5.5;
export const RIGHT = 1.6, BACK = -0.47, HEIGHT = 2.5, FLOOR_END = 5.5;
export const LEFT = -1.35;
/** The hole in the left wall for the window, from the desk side to the bed. Between its posts are the two halves of the door, a pane, and a small window over a panel. */
export const HOLE = { near: 0.16, posts: [0.97, 1.78, 3], far: 3.95, top: 2.2 };

/** Where the bedroom ends, on the far side of the bed. */
export const ROOM_END = 4.75;
/** The glass door in the right wall. */
export const DOOR = { near: 2, far: 4, top: 2.15 };
/* My fan and my aircon. Here and not in bedroom.ts, so they can be found before that file is downloaded. */
export const FAN_AT = [-0.95, 0, 1.6] as const;
/** How much bigger than the real one: next to me, and I am drawn big, it comes up to my shoulder. */
export const FAN_SIZE = 1.1;
export const AIRCON_AT = [-0.97, 2.4, 2.45] as const;
const around = ([x, y, z]: readonly number[], wide: number, high: number, deep: number) => new Box3().setFromCenterAndSize(new Vector3(x, y + high / 2, z), new Vector3(wide, high, deep));
export const COOLING_BOX = { fan: around(FAN_AT, 0.42 * FAN_SIZE, 1.02 * FAN_SIZE, 0.42 * FAN_SIZE), aircon: around(AIRCON_AT, 0.44, 0.3, 0.84) };

function walls() {
  const bumps = (across: number) => relief(512, across, 3, "bumps");
  // Only the inside of a wall throws a shadow, or the sun outside the left wall would leave the desk dark.
  const plaster = (width: number, marks?: (pen: CanvasRenderingContext2D, metre: number) => void) =>
    paint("#ffffff", 0.93, 0, {
      map: picture(1024, 1024, (pen, w, h) => {
        lay(pen, "plaster");
        pen.scale(w / width, h / HEIGHT);
        marks?.(pen, w / width);
      }),
      bumpMap: bumps(width * 1.2), bumpScale: 0.35, shadowSide: FrontSide,
    });
  const luck = dice(21);
  const back = plaster(RIGHT - LEFT, (pen) => {
    const crack = (x: number, from: number, to: number, strength: number) => {
      for (let y = from; y < to; y += 0.012) {
        const next = x + (luck() - 0.5) * 0.006;
        const line = (color: string, shift: number) => {
          pen.strokeStyle = color;
          pen.lineWidth = 0.002 + luck() * 0.0025;
          pen.beginPath();
          pen.moveTo(x - LEFT + shift, HEIGHT - y);
          pen.lineTo(next - LEFT + shift, HEIGHT - y - 0.013);
          pen.stroke();
        };
        // The paint breaks off here and there, so the crack comes and goes.
        const gone = noise(y * 9, x * 40) * strength;
        line(`rgba(110,88,66,${gone})`, 0);
        line(`rgba(255,250,238,${gone})`, 0.004);
        x = next;
      }
    };
    crack(0.42, 1.2, 2.34, 0.4);
    crack(0.36, 0.98, 1.24, 0.25);
    pen.strokeStyle = "rgba(120,98,76,0.35)";
    pen.lineWidth = 0.003;
    for (const [x, y, size] of [[-0.03, 1.86, 0.016], [0.75, 2.06, 0.006], [-0.42, 1.77, 0.005], [1.02, 1.6, 0.005], [1.35, 1.9, 0.008]]) {
      pen.beginPath();
      pen.ellipse(x - LEFT, HEIGHT - y, size, size * 0.8, 0.4, 0.6, 5.4);
      pen.stroke();
    }
  });
  const skirt = paint("#7c4b3d", 0.5, 0, { shadowSide: FrontSide });
  // Open at the back, so it does not block the view through the wall.
  const profile = [[0.012, 0], [0.012, 0.075], [0.012, 0.075], [0.009, 0.086], [0.003, 0.09], [0, 0.09]];
  const step = (v: number) => profile[Math.round(v * (profile.length - 1))];
  const depth = WALL_END - BACK;
  // Drawn as seen from the room, where the desk side is on the right.
  const [near, far] = [BACK - HOLE.near, BACK - HOLE.far];
  const side = new Shape([[-depth, 0], [far, 0], [far, HOLE.top], [near, HOLE.top], [near, 0], [0, 0], [0, HEIGHT], [-depth, HEIGHT]].map(([x, y]) => new Vector2(x, y)));
  const plain = plaster(depth), long = ROOM_END - BACK;
  return [
    at(new Mesh(new PlaneGeometry(RIGHT - LEFT, HEIGHT), back), (LEFT + RIGHT) / 2, HEIGHT / 2, BACK),
    at(laid(new Mesh(new ShapeGeometry(side), plain), (p) => [p.x / depth + 1, p.y / HEIGHT]), LEFT, 0, BACK, 0, Math.PI / 2),
    at(laid(new Mesh(new PlaneGeometry(long, HEIGHT), plain), (p) => [(p.x + long / 2) / depth, p.y / HEIGHT + 0.5]), RIGHT, HEIGHT / 2, BACK + long / 2, 0, -Math.PI / 2),
    sheet(1, profile.length - 1, skirt, (u, v) => [lerp(LEFT, RIGHT, u), step(v)[1], BACK + step(v)[0]]),
    ...[[BACK, DOOR.near], [DOOR.far, ROOM_END]].map(([from, to]) => sheet(1, profile.length - 1, skirt, (u, v) => [RIGHT - step(v)[0], step(v)[1], lerp(from, to, u)])),
    ...[[WALL_END, HOLE.far], [HOLE.near, BACK]].map(([from, to]) => sheet(1, profile.length - 1, skirt, (u, v) => [LEFT + step(v)[0], step(v)[1], lerp(from, to, u)])),
  ];
}

function laminate() {
  const map = tiled(picture(512, 1024, (pen) => lay(pen, "laminate")));
  const floor = block(RIGHT - LEFT, 0.01, FLOOR_END - BACK, paint("#ffffff", 0.42, 0, { map, bumpMap: map, bumpScale: 0.4 }), 0.001, 1);
  return laid(at(floor, (LEFT + RIGHT) / 2, -0.005, (BACK + FLOOR_END) / 2), (p) => [p.z / TILE, p.x / TILE]);
}

function rug() {
  const WIDE = 1.2, DEEP = 0.8, STRANDS = 18500;
  const luck = dice(5);
  const strand = new BufferGeometry();
  strand.setAttribute("position", new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.42, 0.62, 0.22, 0.42, 0.62, 0.22, 0, 0.86, 0.78], 3));
  // Shaded as a soft pile instead of as flat blades.
  strand.setAttribute("normal", new Float32BufferAttribute([0, 0.5, -0.86, 0, 0.5, -0.86, 0, 0.85, -0.5, 0, 0.85, -0.5, 0, 1, 0], 3));
  strand.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 0, 0.6, 1, 0.6, 0.5, 1], 2));
  strand.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]);
  const pile = new InstancedMesh(strand, paint("#ffffff", 0.75, 0, { side: DoubleSide }), STRANDS);
  const spot = new Object3D(), color = new Color(), shades = ["#43322c", "#614b42", "#7d6458", "#a0887a"].map((shade) => new Color(shade));
  for (let i = 0; i < STRANDS; i++) {
    // Some extra strands along the edge hide the backing.
    let x = luck() - 0.5, z = luck() - 0.5;
    const edge = i % 9 === 0;
    if (edge) i % 2 ? (x = Math.sign(x) * 0.49) : (z = Math.sign(z) * 0.488);
    x *= WIDE;
    z *= DEEP;
    // Neighbours lean the same way, which gives the tufts.
    const lean = edge ? Math.atan2(i % 2 ? x : 0, i % 2 ? 0 : z) + (luck() - 0.5) : noise(x * 17 + 30, z * 17 + 30) * 12 + (luck() - 0.5) * 1.8;
    const length = 0.036 + luck() * 0.024;
    spot.position.set(x, 0.006, z);
    spot.rotation.set(edge ? 0.35 + luck() * 0.3 : luck() * 0.5, lean, (luck() - 0.5) * 0.5, "YXZ");
    spot.scale.set(0.0036 + luck() * 0.0022, length, length);
    spot.updateMatrix();
    pile.setMatrixAt(i, spot.matrix);
    const shade = Math.min(2.99, (noise(x * 24, z * 24 + 9) * 0.45 + luck() * 0.55) * 3);
    pile.setColorAt(i, color.lerpColors(shades[Math.floor(shade)], shades[Math.floor(shade) + 1], shade % 1));
  }
  const whole = new Group().add(at(block(WIDE - 0.03, 0.01, DEEP - 0.03, paint("#4a3830", 1), 0.004), 0, 0.005, 0), pile);
  return at(whole, -0.2, 0, 0.85);
}

export function createRoom(): Item {
  return join([...walls(), laminate()]).add(rug());
}

const DESK = { ...TOP, thick: 0.0508, top: 0.74 }; // the top is 2 inches of acacia

function deskTop() {
  const { wide, deep, thick, top } = DESK;
  const map = tiled(picture(1024, 1024, (pen) => lay(pen, "deskTop")));
  const wood = new MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 0.25, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.18 });
  const slab = laid(block(wide, thick, deep, wood, 0.004, 3), (p, n) => {
    const side = Math.abs(n.y) < 0.6;
    const alongSide = side && Math.abs(n.z) > Math.abs(n.x);
    return [(p.x + (side && !alongSide ? p.y : 0)) / wide + 0.5, 0.5 - (p.z * 0.998 + (alongSide ? p.y + 0.06 : 0)) / deep];
  });
  return at(slab, 0, top - thick / 2, 0);
}

export function createDesk(): Item {
  const under = DESK.top - DESK.thick;
  const silver = paint("#9d9891", 0.48, 0.45), inner = paint("#aba69f", 0.35, 0.6), black = paint("#17171a", 0.5, 0.3), steel = paint("#8b8b8b", 0.3, 0.9);
  const LEG = 0.66, FOOT = 0.68;

  const side = new Shape([[-FOOT / 2, 0], [FOOT / 2, 0], [FOOT / 2, 0.01], [FOOT / 2 - 0.045, 0.03], [-FOOT / 2 + 0.045, 0.03], [-FOOT / 2, 0.01]].map(([x, y]) => new Vector2(x, y)));
  /** The foot and the outer column stay on the floor. */
  const foot = (x: number) => [
    at(new Mesh(new ExtrudeGeometry(side, { depth: 0.092, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), silver), x - 0.046, 0.007, 0, 0, Math.PI / 2),
    at(block(0.078, 0.54, 0.108, silver, 0.004, 3), x, 0.306, 0),
    at(block(0.07, 0.006, 0.1, black, 0.002), x, 0.578, 0),
    ...[-1, 1].flatMap((end) => [
      at(rod(0.016, 0.007, black), x, 0.0035, end * (FOOT / 2 - 0.06)),
      at(rod(0.0055, 0.003, steel, 0.0045), x, 0.0402, end * 0.075),
    ]),
  ];
  /** The inner column and the plate that carries the top go up. Most of the column is hidden in the outer one while the desk is low. */
  const riser = (x: number) => [
    at(block(0.066, 0.54, 0.096, inner, 0.004, 3), x, 0.402, 0),
    at(block(0.07, 0.022, 0.56, black, 0.003), x, under - 0.0112, 0),
    ...[-1, 1].map((end) => at(rod(0.006, 0.003, steel), x, under - 0.0235, end * 0.25)),
  ];

  let height = DESK.top;
  const face = paint("#ffffff", 0.22, 0, {
    map: picture(512, 128, (pen, w, h) => {
      pen.fillStyle = "#0b0b0d";
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = "#17191c";
      pen.fillRect(196, 26, 104, 60);
      pen.fillStyle = "#8f9aa0";
      pen.font = "500 40px monospace";
      pen.textAlign = "center";
      pen.fillText((height * 100).toFixed(1), 248, 70);
      pen.strokeStyle = pen.fillStyle = "#a9a9a9";
      pen.lineWidth = 4;
      for (const [x, turn] of [[56, -1], [134, 1]]) {
        pen.beginPath();
        pen.arc(x, 62, 25, 0, 7);
        pen.moveTo(x - 10, 62 - turn * 5);
        pen.lineTo(x, 62 + turn * 6);
        pen.lineTo(x + 10, 62 - turn * 5);
        pen.stroke();
      }
      pen.font = "500 28px sans-serif";
      ["1", "2", "3", "M"].forEach((label, i) => pen.fillText(label, 338 + i * 45, 72));
    }),
  });
  const panel = new Group().add(
    block(0.15, 0.036, 0.062, paint("#0e0e10", 0.25), 0.005, 3),
    at(block(0.1535, 0.0385, 0.006, silver, 0.003, 3), 0, 0, 0.0265),
    at(block(0.148, 0.033, 0.006, paint("#0b0b0d", 0.2), 0.0028, 3), 0, 0, 0.029),
    at(new Mesh(new PlaneGeometry(0.138, 0.0275), face), 0, 0, 0.0325),
  );

  const top = join([
    deskTop(), ...riser(-LEG), ...riser(LEG),
    at(block(LEG * 2 - 0.066, 0.04, 0.05, black, 0.003), 0, under - 0.043, 0),
    // The motor box in the middle of the beam.
    at(block(0.2, 0.034, 0.09, black, 0.004), -0.3, under - 0.018, 0),
  ]);
  const buttons = at(join([panel]), 0.62, under - 0.0195, 0.355);
  const desk = join([...foot(-LEG), ...foot(LEG), at(block(0.081, 0.003, 0.111, black, 0.001), -LEG, 0.52, 0, 0.06)]).add(top.add(buttons));
  desk.userData = {
    panel: buttons,
    /** Puts the top this much higher, with its height on the display. */
    lift: (rise: number) => {
      top.position.y = rise;
      if (height.toFixed(3) === (DESK.top + rise).toFixed(3)) return;
      height = DESK.top + rise;
      face.map!.userData.redraw();
    },
  };
  return desk;
}

export function createMat(): Item {
  const WIDE = 0.92, DEEP = 0.42, ROUND = 0.014, EDGE = 0.002;
  const w = WIDE / 2 - EDGE, d = DEEP / 2 - EDGE;
  const outline = new Shape();
  outline.moveTo(-w + ROUND, -d).lineTo(w - ROUND, -d).absarc(w - ROUND, -d + ROUND, ROUND, -Math.PI / 2, 0);
  outline.lineTo(w, d - ROUND).absarc(w - ROUND, d - ROUND, ROUND, 0, Math.PI / 2);
  outline.lineTo(-w + ROUND, d).absarc(-w + ROUND, d - ROUND, ROUND, Math.PI / 2, Math.PI);
  outline.lineTo(-w, -d + ROUND).absarc(-w + ROUND, -d + ROUND, ROUND, Math.PI, Math.PI * 1.5);

  const weave = relief(64, 60, 28, (x, y) => 0.5 + 0.25 * Math.sin((x / 64) * Math.PI * 16) * Math.sin((y / 64) * Math.PI * 16) + (noise(x, y) - 0.5) * 0.5);
  const cloth = paint("#ffffff", 0.92, 0, {
    bumpMap: weave, bumpScale: 0.5,
    map: picture(1024, 512, (pen, width, height) => {
      lay(pen, "mat");
      pen.scale(width / WIDE, height / DEEP);
      // Small bracket mark that opens towards the person, with a dot under its right end.
      pen.strokeStyle = pen.fillStyle = "#cfcfca";
      pen.lineWidth = 0.0024;
      pen.beginPath();
      pen.moveTo(WIDE - 0.05, DEEP - 0.027);
      pen.lineTo(WIDE - 0.05, DEEP - 0.033);
      pen.lineTo(WIDE - 0.026, DEEP - 0.033);
      pen.lineTo(WIDE - 0.026, DEEP - 0.027);
      pen.stroke();
      pen.fillRect(WIDE - 0.0272, DEEP - 0.0245, 0.0024, 0.0024);
    }),
  });
  const body = new Mesh(new ExtrudeGeometry(outline, { depth: 0.0036, bevelEnabled: false, curveSegments: 8 }), cloth);
  laid(body, (p) => [p.x / WIDE + 0.5, p.y / DEEP + 0.5]);
  const thread = paint("#ffffff", 0.7, 0, {
    map: tiled(picture(16, 16, (pen) => {
      pen.fillStyle = "#0c0c0d";
      pen.fillRect(0, 0, 16, 16);
      pen.fillStyle = "#2f2f33";
      pen.fillRect(3, 0, 9, 16);
    }), 1100, 1),
  });
  const rim = new CatmullRomCurve3(outline.getSpacedPoints(280).slice(0, -1).map((p) => new Vector3(p.x, EDGE, -p.y)), true);
  return join([at(body, 0, 0, 0, -Math.PI / 2), new Mesh(new TubeGeometry(rim, 300, EDGE, 8, true), thread)]);
}
