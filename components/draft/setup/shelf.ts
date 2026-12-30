import {
  BackSide, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, FrontSide, Group, LatheGeometry, MathUtils, Mesh, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, Shape, ShapeUtils, SphereGeometry, SplineCurve, SRGBColorSpace, TextureLoader, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material,
  type Object3D,
} from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { DRINKS, type Drink } from "../deskApps";
import { createBook, type Book } from "./books";
import { at, block, join, paint, picture, type Item } from "./kit";
import { pictureUrl } from "../../../lib/pictureUrl";

const WIDTH = 0.45, DEPTH = 0.42, HEIGHT = 0.7;

/** The same "random" numbers on every visit. */
function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/* ---------- wood ---------- */

function wood(base: string, streak: string, roughness: number) {
  const roll = dice(7);
  const grain = picture(512, 512, (pen, w, h) => {
    pen.fillStyle = base;
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = streak;
    for (let i = 0; i < 420; i++) {
      const x = roll() * w, y = roll() * h, long = 60 + roll() * 260, bend = (roll() - 0.5) * 8;
      pen.globalAlpha = 0.04 + roll() * 0.16;
      pen.lineWidth = 0.4 + roll() * 1.1;
      // Drawn again one width to the left, so the tiles meet without a seam.
      for (const start of [x, x - w]) {
        pen.beginPath();
        pen.moveTo(start, y);
        pen.quadraticCurveTo(start + long / 2, y + bend, start + long, y);
        pen.stroke();
      }
    }
  });
  grain.wrapS = grain.wrapT = RepeatWrapping;
  return new MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 0.25, roughness });
}

/** Lays the grain on every side at its true size, running along x (or along y on the sides). */
function grained(mesh: Mesh, size = 0.24) {
  const { position, normal, uv } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    if (ny > nx && ny > nz) uv.setXY(i, x / size, z / size);
    else if (nx > nz) uv.setXY(i, y / size, z / size);
    else uv.setXY(i, x / size, y / size);
  }
  return mesh;
}

/** A flat shape with a thickness and softened edges, centred on z=0. */
function slab(shape: Shape, thick: number, bevel: number, material: Material) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: thick - bevel * 2, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10,
  });
  return new Mesh(geometry.translate(0, 0, bevel - thick / 2), material);
}

function cabinet() {
  const black = wood("#1a1716", "#3d3531", 0.44), inside = paint("#070605", 0.9);
  const side = 0.018, top = 0.02, plinth = 0.045;
  const parts: Mesh[] = [
    at(grained(block(WIDTH, top, DEPTH, black, 0.0015)), 0, HEIGHT - top / 2, 0),
    at(grained(block(WIDTH - side * 2, 0.05, 0.016, black, 0.001)), 0, 0.03, DEPTH / 2 - 0.045),
    at(grained(block(WIDTH - side * 2, HEIGHT - top - 0.02, 0.008, black, 0.001)), 0, (HEIGHT - top) / 2, -DEPTH / 2 + 0.012),
    at(block(WIDTH - side * 2, HEIGHT - top - plinth, DEPTH - 0.06, inside, 0.001), 0, (HEIGHT - top + plinth) / 2, -0.01),
  ];
  for (const x of [-1, 1]) parts.push(at(grained(block(side, HEIGHT - top, DEPTH - 0.002, black, 0.0015)), x * (WIDTH - side) / 2, (HEIGHT - top) / 2, 0));

  // Three shallow drawers over two deep ones. A long shallow dip in the upper edge is the grip.
  const gap = 0.004, half = (WIDTH - side * 2) / 2 - 0.0025, free = HEIGHT - top - plinth;
  let y = HEIGHT - top;
  for (const share of [0.16, 0.16, 0.16, 0.26, 0.26]) {
    const tall = free * share - gap;
    y -= tall + gap;
    const front = new Shape();
    front.moveTo(-half, 0);
    front.lineTo(half, 0);
    front.lineTo(half, tall);
    front.lineTo(0.12, tall);
    front.bezierCurveTo(0.07, tall, 0.06, tall - 0.013, 0, tall - 0.013);
    front.bezierCurveTo(-0.06, tall - 0.013, -0.07, tall, -0.12, tall);
    front.lineTo(-half, tall);
    parts.push(at(grained(slab(front, 0.017, 0.0014, black)), 0, y, DEPTH / 2 - 0.011));
  }
  return join(parts);
}

/** Draws see-through parts back faces first, as three does with DoubleSide, but without it looking up both programs again on every draw. */
function twoPass<T extends Object3D>(joined: T) {
  const pairs = new Map<Material, Material[]>();
  for (const part of joined.children as Mesh<BufferGeometry, Material | Material[]>[]) {
    const material = part.material as Material;
    if (!material.transparent || material.side !== DoubleSide || material.forceSinglePass) continue;
    // clone() leaves out the two shader hooks
    const { onBeforeCompile, customProgramCacheKey } = material;
    const pair = pairs.get(material) ?? [BackSide, FrontSide].map((side) => Object.assign(material.clone(), { side, onBeforeCompile, customProgramCacheKey }));
    pairs.set(material, pair);
    const { count } = part.geometry.attributes.position; // joined parts have no index
    part.geometry.addGroup(0, count, 0);
    part.geometry.addGroup(0, count, 1);
    part.material = pair;
  }
  return joined;
}

/* ---------- glass awards ---------- */

const spline = (points: number[][], steps = 14) => new SplineCurve(points.map(([x, y]) => new Vector2(x, y))).getPoints(steps);
const corners = (points: number[][]) => points.map(([x, y]) => new Vector2(x, y));
const oblong = (w: number, h: number) => corners([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]);

/** Moves an anticlockwise outline inwards. */
function inset(outline: Vector2[], by: number) {
  const inward = (from: Vector2, to: Vector2) => new Vector2(from.y - to.y, to.x - from.x).normalize();
  return outline.map((point, i) => {
    const before = inward(outline.at(i - 1)!, point), after = inward(point, outline[(i + 1) % outline.length]);
    return before.clone().add(after).multiplyScalar(by / (1 + before.dot(after))).add(point);
  });
}

/** Glass whose bevels catch the light: every facet has a bright line on both rims, drawn in the texture. */
function crystal(tint: string, alpha: number, shade: string) {
  const roll = dice(11);
  const facet = picture(256, 64, (pen, w, h) => {
    pen.globalAlpha = alpha;
    pen.fillStyle = tint;
    pen.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      pen.globalAlpha = roll() * 0.4;
      pen.fillStyle = i % 3 ? shade : "#ffffff";
      pen.fillRect(roll() * w, 0, 6 + roll() * 34, h);
    }
    pen.globalAlpha = 0.95;
    pen.fillStyle = "#ffffff";
    pen.fillRect(0, 0, w, 5);
    pen.fillRect(0, h - 5, w, 5);
  });
  facet.wrapS = RepeatWrapping;
  return new MeshStandardMaterial({
    map: facet, emissive: "#ffffff", emissiveMap: facet, emissiveIntensity: 0.12, roughness: 0.06, transparent: true, depthWrite: false, side: DoubleSide,
  });
}

/** A piece of glass with a bevelled rim. `face` covers its front; without it the front is clear too. */
function glass(outline: Vector2[], thick: number, bevel: number, rim: Material, face: Material = rim) {
  const inner = inset(outline, bevel), z = thick / 2, slope = Math.min(bevel * 0.6, thick * 0.3);
  const rings = [{ line: inner, z }, { line: outline, z: z - slope }, { line: outline, z: slope - z }, { line: inner, z: -z }];
  const xs = inner.map((p) => p.x), ys = inner.map((p) => p.y);
  const left = Math.min(...xs), low = Math.min(...ys), wide = Math.max(...xs) - left, tall = Math.max(...ys) - low;
  const triangles = ShapeUtils.triangulateShape(inner, []);
  const build = (fill: (add: (p: Vector2, z: number, u: number, v: number) => void) => void) => {
    const position: number[] = [], uv: number[] = [];
    fill((p, depth, u, v) => { position.push(p.x, p.y, depth); uv.push(u, v); });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    return toCreasedNormals(geometry, 0.35);
  };
  const front = build((add) => {
    for (const corner of triangles.flat()) add(inner[corner], z, (inner[corner].x - left) / wide, (inner[corner].y - low) / tall);
  });
  // A clear front uses the calm middle of the facet texture, away from its bright rims.
  if (face === rim) front.attributes.uv.array.fill(0.5);
  const edges = build((add) => {
    for (const corner of triangles.flatMap(([a, b, c]) => [a, c, b])) add(inner[corner], -z, 0.5, 0.5);
    for (let ring = 0; ring < 3; ring++) {
      const near = rings[ring], far = rings[ring + 1];
      let along = 0;
      for (let i = 0; i < outline.length; i++) {
        const j = (i + 1) % outline.length, next = along + outline[i].distanceTo(outline[j]) / 0.07;
        add(near.line[i], near.z, along, 0); add(far.line[i], far.z, along, 1); add(far.line[j], far.z, next, 1);
        add(near.line[i], near.z, along, 0); add(far.line[j], far.z, next, 1); add(near.line[j], near.z, next, 0);
        along = next;
      }
    }
  });
  return [new Mesh(edges, rim), new Mesh(front, face)];
}

type Line = [text: string, size: number, fromTop: number, weight?: string];

/** The frosted silver face with the company logo and its lettering. Sizes are in millimetres. */
function engraving(outline: Vector2[], bevel: number, shift: number, logo: { wide: number; fromTop: number }, lines: Line[]) {
  const xs = outline.map((p) => p.x), ys = outline.map((p) => p.y), scale = 5;
  const wide = (Math.max(...xs) - Math.min(...xs) - bevel * 2) * 1000, tall = (Math.max(...ys) - Math.min(...ys) - bevel * 2) * 1000;
  const roll = dice(23);
  const map = picture(Math.round(wide * scale), Math.round(tall * scale), (pen, w, h) => {
    pen.fillStyle = "rgba(158,153,144,0.8)";
    pen.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      pen.fillStyle = roll() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(120,114,106,0.25)";
      pen.fillRect(roll() * w, roll() * h, 1.6, 1.6);
    }
    pen.scale(scale, scale);
    pen.textAlign = "center";
    pen.fillStyle = "#23221f";
    for (const [text, size, fromTop, weight = "400"] of lines) {
      pen.font = `${weight} ${size}px Montserrat, "Segoe UI", Arial, sans-serif`;
      pen.fillText(text, wide / 2 + shift, fromTop);
    }
    const image = new Image();
    image.onload = () => {
      pen.drawImage(image, (wide - logo.wide) / 2 + shift, logo.fromTop, logo.wide, (logo.wide * image.height) / image.width);
      map.needsUpdate = true;
    };
    image.src = pictureUrl("/desk/webdev200.png");
  });
  return new MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.15, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true });
}

function awards() {
  const clear = crystal("#c4dad0", 0.22, "#5f766c"), smoke = paint("#0b0b0c", 0.15), teal = crystal("#1f7f70", 0.8, "#0d4a48"), blue = crystal("#12349a", 0.8, "#0a1c5c");

  const shield = [
    ...spline([[0.042, 0], [0.064, 0.042], [0.076, 0.09], [0.069, 0.146]]),
    ...spline([[-0.058, 0.182], [-0.076, 0.13], [-0.076, 0.08], [-0.058, 0.035], [-0.034, 0]]),
  ];
  const wave = [
    ...spline([[-0.036, 0], [-0.066, 0.03], [-0.086, 0.076], [-0.087, 0.13]]).reverse(),
    ...spline([[0.044, 0], [0.048, 0.021]], 1),
    ...spline([[0.02, 0.0205], [-0.012, 0.025], [-0.042, 0.05], [-0.061, 0.088], [-0.066, 0.124]]),
  ];
  const sea = new MeshStandardMaterial({
    map: picture(8, 256, (pen, w, h) => {
      const fade = pen.createLinearGradient(0, 0, 0, h);
      fade.addColorStop(0, "#3f9d87");
      fade.addColorStop(0.55, "#14594f");
      fade.addColorStop(1, "#0d3a63");
      pen.fillStyle = fade;
      pen.fillRect(0, 0, w, h);
    }),
    transparent: true, opacity: 0.9, depthWrite: false, roughness: 0.08,
  });
  const innovation = join([
    ...glass(oblong(0.15, 0.015), 0.047, 0.003, clear),
    ...glass(shield, 0.009, 0.005, clear, engraving(shield, 0.005, 4, { wide: 68, fromTop: 41 }, [
      ["Tech-Driven", 13, 78, "700"], ["Innovation Award", 13, 94, "700"], ["20 December 2024", 8, 117, "500"],
    ])).map((part) => at(part, 0, 0.015, -0.004)),
    ...glass(wave, 0.008, 0.0032, teal, sea).map((part) => at(part, 0, 0.015, 0.0055)),
  ]);

  const gem = corners([[-0.04, 0], [0.036, 0], [0.063, 0.046], [0.063, 0.079], [0.021, 0.158], [-0.012, 0.158], [-0.048, 0.137], [-0.065, 0.076]]);
  const service = join([
    ...glass(oblong(0.135, 0.014), 0.05, 0.003, clear),
    at(block(0.08, 0.009, 0.03, smoke, 0.0006), 0, 0.0185, 0),
    ...glass(oblong(0.106, 0.007), 0.036, 0.0015, clear).map((part) => at(part, 0, 0.023, 0)),
    ...glass(gem, 0.013, 0.0065, clear, engraving(gem, 0.0065, 0, { wide: 54, fromTop: 27 }, [
      ["In Appreciation of", 9, 52, "700"], ["5 Years of Dedicated", 9, 63.5, "700"], ["Service", 9, 75, "700"],
      ["Christian Lugod", 10, 95, "800"], ["28 February 2026", 6.5, 112, "500"],
    ])).map((part) => at(part, 0, 0.03, 0)),
  ]);

  const fan = [
    ...corners([[-0.036, 0], [0.036, 0]]),
    ...spline([[0.07, 0.138], [0.04, 0.161], [0, 0.17], [-0.04, 0.161], [-0.07, 0.138]], 24),
  ];
  const excellence = join([
    ...glass(oblong(0.125, 0.012), 0.055, 0.0025, blue),
    ...glass(oblong(0.1, 0.01), 0.042, 0.002, blue).map((part) => at(part, 0, 0.012, 0)),
    ...glass(fan, 0.018, 0.0055, clear, engraving(fan, 0.0055, 0, { wide: 62, fromTop: 26 }, [
      ["Technology &", 10.5, 56, "700"], ["Automation", 10.5, 69.5, "700"], ["Excellence Award", 10.5, 83, "700"],
      ["17 January 2026", 7, 104, "500"],
    ])).map((part) => at(part, 0, 0.022, 0)),
  ]);
  // Each award keeps its own place, so that glass behind glass is drawn in the right order.
  return { innovation: at(twoPass(innovation), -0.137, 0, -0.085, 0, 0.35), service: at(twoPass(service), -0.013, 0, -0.17), excellence: at(twoPass(excellence), 0.147, 0, -0.085, 0, -0.42) };
}

/* ---------- school certificates ---------- */

/**
 * The certificates on their backing boards, stacked against the wall behind the glass awards, each showing a part of itself.
 * `spread` lifts them over the awards to stand side by side in front of the unit, and puts them back. It says whether they moved.
 */
function certificates() {
  // The picture is made from the Awards list by scripts/render-certificates.mjs, side by side in this order.
  const map = new TextureLoader().load("/desk/certificates.webp");
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const sheet = new MeshStandardMaterial({ map, roughness: 0.8, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.12 });
  const wooden = paint("#8a6d4f", 0.75);
  const boards = [0, 1, 2].map((i) => {
    const face = new PlaneGeometry(0.176, 0.228), { uv } = face.attributes;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (uv.getX(j) + i) / 3);
    // The middle of its foot is its place, so that it leans from there.
    return new Group().add(at(block(0.192, 0.244, 0.008, wooden, 0.0012), 0, 0.122, 0), at(new Mesh(face, sheet), 0, 0.122, 0.0043));
  });
  let out = 0; // 0 in the stack, 1 side by side
  const place = () => boards.forEach((board, i) => {
    // Up first, then forward, over the glass awards.
    const up = MathUtils.smoothstep(out, 0, 0.55), forward = MathUtils.smoothstep(out, 0.55, 1);
    board.position.set(
      MathUtils.lerp(-0.105 + i * 0.085, (i - 1) * 0.21, up),
      MathUtils.lerp(HEIGHT, 0.9, up),
      MathUtils.lerp(-0.216 + i * 0.008, 0.07, forward),
    );
    board.rotation.x = -0.28 * (1 - up);
  });
  place();
  const spread = (gap: number, wanted: boolean, jump: boolean) => {
    const goal = Number(wanted);
    if (out === goal) return false;
    out = jump ? goal : MathUtils.clamp(out + Math.sign(goal - out) * gap * 1.5, 0, 1);
    place();
    return true;
  };
  const [capstone, techvoc, academic] = boards;
  return { plaques: { capstone, techvoc, academic }, spread };
}

/* ---------- books ---------- */

function cover(w: number, h: number, round: number) {
  const shape = new Shape(), x = w / 2, y = h / 2;
  shape.moveTo(-x, -y);
  shape.lineTo(x - round, -y);
  shape.quadraticCurveTo(x, -y, x, -y + round);
  shape.lineTo(x, y - round);
  shape.quadraticCurveTo(x, y, x - round, y);
  shape.lineTo(-x, y);
  return shape;
}

const pageLines = (color: string, dark: string) => picture(8, 128, (pen, w, h) => {
  const roll = dice(3);
  pen.fillStyle = color;
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = dark;
  for (let y = 0; y < h; y += 2) {
    pen.globalAlpha = roll() * 0.55;
    pen.fillRect(0, y, w, 1);
  }
});

function books(): Record<"bible" | "mastery", Book> {
  const roll = dice(41);
  const hide = picture(512, 512, (pen, w, h) => {
    pen.fillStyle = "#808080";
    pen.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      pen.fillStyle = roll() > 0.5 ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)";
      pen.beginPath();
      pen.ellipse(roll() * w, roll() * h, 1 + roll() * 3, 1 + roll() * 1.6, roll() * 3, 0, 7);
      pen.fill();
    }
  });
  hide.wrapS = hide.wrapT = RepeatWrapping;
  const leather = new MeshStandardMaterial({ color: "#131211", roughness: 0.5, bumpMap: hide, bumpScale: 0.6 });
  const gilt = new MeshStandardMaterial({ map: pageLines("#c99b3f", "#5f4310"), roughness: 0.36, metalness: 0.55 });
  const paper = paint("#ffffff", 0.9, 0, { map: pageLines("#c9c5bc", "#77736b") });
  const flat = -Math.PI / 2;

  const w = 0.145, h = 0.21, thick = 0.032;
  const title = new MeshStandardMaterial({
    map: picture(768, 384, (pen) => {
      pen.textAlign = "center";
      pen.fillStyle = "#d8b06a";
      pen.font = "italic 62px 'Segoe Script', 'Palatino Linotype', serif";
      pen.fillText("The", 384, 92);
      pen.font = "600 112px 'Palatino Linotype', Palatino, Georgia, serif";
      pen.fillText("HOLY BIBLE", 384, 204, 720);
      pen.fillRect(379, 246, 10, 92);
      pen.fillRect(354, 270, 60, 10);
    }),
    transparent: true, depthWrite: false, roughness: 0.35, metalness: 0.45, emissive: "#d8b06a", emissiveIntensity: 0.05,
  });
  title.emissiveMap = title.map;
  const label = new Mesh(new BufferGeometry(), title);
  label.geometry.setAttribute("position", new Float32BufferAttribute([-0.054, 0, 0.027, 0.054, 0, 0.027, 0.054, 0, -0.027, -0.054, 0, 0.027, 0.054, 0, -0.027, -0.054, 0, -0.027], 3));
  label.geometry.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  label.geometry.computeVertexNormals();

  const spine = new Mesh(new LatheGeometry(corners([[0, -h / 2], [thick / 2 - 0.002, -h / 2], [thick / 2, -h / 2 + 0.002], [thick / 2, h / 2 - 0.002], [thick / 2 - 0.002, h / 2], [0, h / 2]]), 20, Math.PI, Math.PI), leather);
  spine.scale.x = 0.45;
  const half = thick / 2 - 0.00225;
  const bible = createBook({
    wide: w, tall: h, middle: thick / 2, title: "Holy Bible",
    front: [
      at(grained(slab(cover(w, h, 0.012), 0.0026, 0.0011, leather), 0.1), 0, thick - 0.0013, 0, flat),
      at(block(w - 0.006, half, h - 0.01, gilt, 0.001), -0.002, (thick + half) / 2, 0),
      at(label, 0.003, thick + 0.0004, -0.045),
    ],
    back: [
      at(grained(slab(cover(w, h, 0.012), 0.0026, 0.0011, leather), 0.1), 0, 0.0013, 0, flat),
      at(block(w - 0.006, half, h - 0.01, gilt, 0.001), -0.002, (thick - half) / 2, 0),
      // The end of the ribbon marker.
      at(block(0.007, 0.007, 0.001, leather, 0.0003), -0.05, 0.012, h / 2 - 0.0046),
    ],
    spine: at(spine, -w / 2 + 0.0005, thick / 2, 0, flat),
  }, -0.096, 0.07, 0.09);

  const pw = 0.156, ph = 0.235;
  const jacket = paint("#ffffff", 0.32, 0.5, {
    map: picture(512, 768, (pen, x, y) => {
      pen.fillStyle = "#191714";
      pen.fillRect(0, 0, x, y);
      // Two gold spires make the big M of the cover.
      pen.fillStyle = "#b08a35";
      for (const side of [0, 1]) {
        pen.beginPath();
        pen.moveTo(x * (side ? 1 : 0), y);
        pen.lineTo(x * (side ? 1 : 0), y * 0.72);
        pen.lineTo(x * (side ? 0.76 : 0.24), y * 0.19);
        pen.lineTo(x * 0.5, y);
        pen.fill();
      }
      pen.textAlign = "center";
      pen.fillStyle = "#c8452f";
      pen.font = "600 30px 'Palatino Linotype', Palatino, Georgia, serif";
      pen.fillText("ROBERT GREENE", x / 2, y * 0.12);
      pen.fillStyle = "#d2ad55";
      pen.font = "600 58px 'Palatino Linotype', Palatino, Georgia, serif";
      [..."MASTERY"].forEach((letter, i) => pen.fillText(letter, x / 2, y * (0.25 + i * 0.092)));
    }),
  });
  const front = slab(cover(pw, ph, 0.002), 0.0008, 0.0002, jacket);
  const { position, uv } = front.geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / pw + 0.5, position.getY(i) / ph + 0.5);
  const black = paint("#191714", 0.45);
  const mastery = createBook({
    wide: pw, tall: ph, middle: 0.0191, title: "Mastery",
    front: [at(front, 0, 0.0378, 0, flat), at(block(pw - 0.0025, 0.0183, ph - 0.002, paper, 0.0006), -0.0004, 0.02825, 0)],
    back: [at(slab(cover(pw, ph, 0.002), 0.0008, 0.0002, black), 0, 0.0005, 0, flat), at(block(pw - 0.0025, 0.0183, ph - 0.002, paper, 0.0006), -0.0004, 0.00995, 0)],
    spine: at(block(0.001, 0.0376, ph, black, 0.0004), -pw / 2 + 0.0002, 0.019, 0),
  }, 0.096, 0.0745, -0.05);
  return { bible, mastery };
}

/* ---------- dried leaves ---------- */

/** A flat dried leaf along a line, a little cupped, turning from `turn` to `turn + twist`. */
function leaf(points: Vector3[], width: number, turn: number, twist: number, material: Material, tip = 0.15) {
  const line = new CatmullRomCurve3(points), steps = 22, position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, middle = line.getPoint(t), tangent = line.getTangent(t), angle = turn + twist * t;
    const across = new Vector3(Math.cos(angle), 0, Math.sin(angle)).addScaledVector(tangent, -(Math.cos(angle) * tangent.x + Math.sin(angle) * tangent.z)).normalize();
    const out = tangent.clone().cross(across), half = (width / 2) * Math.min(1, 0.45 + t * 2, tip + (1 - t) * 6);
    for (const s of [-1, 0, 1]) {
      const p = middle.clone().addScaledVector(across, s * half).addScaledVector(out, s === 0 ? half * 0.35 : 0);
      position.push(p.x, p.y, p.z);
      uv.push(s / 2 + 0.5, t);
    }
    if (i < steps) for (const s of [0, 1]) {
      const a = i * 3 + s;
      index.push(a, a + 1, a + 4, a, a + 4, a + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

function driedLeaves() {
  const roll = dice(97);
  const fibres = (base: string) => new MeshStandardMaterial({
    side: DoubleSide, roughness: 0.85,
    map: picture(64, 256, (pen, w, h) => {
      pen.fillStyle = base;
      pen.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        pen.fillStyle = i % 2 ? "rgba(60,38,28,0.22)" : "rgba(255,226,205,0.16)";
        pen.fillRect(roll() * w, 0, 1 + roll() * 2, h);
      }
    }),
  });
  const tones = [fibres("#9a7766"), fibres("#84614f"), fibres("#ab8a78")];
  const ribbon = paint("#ec9a63", 0.32, 0, { side: DoubleSide });
  const clay = paint("#6d625a", 0.55);
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const neck = 0.125;
  // The bundle leans a little to the right and opens at the top.
  const middle = (y: number) => 0.012 + (y - neck) * 0.11;

  const parts: Mesh[] = [
    new Mesh(new LatheGeometry(spline([[0, 0.001], [0.02, 0.001], [0.028, 0.02], [0.03, 0.05], [0.021, 0.095], [0.0165, 0.118], [0.0185, neck], [0.016, neck], [0.0135, 0.115], [0.015, 0.09]], 40), 40), clay),
  ];
  for (let i = 0; i < 30; i++) {
    const angle = i * 2.4, near = 0.003 + 0.0085 * Math.sqrt(i / 30), high = 0.6 + roll() * 0.19, open = 0.02 + roll() * 0.055;
    const x = Math.cos(angle), z = Math.sin(angle) * 0.7;
    parts.push(leaf([
      v(x * near * 0.6, 0.06, z * near * 0.6),
      v(middle(0.17) - 0.006 + x * near * 0.7, 0.17, z * near * 0.7),
      v(middle(0.32) + x * near * 1.7, 0.32, z * near * 1.7),
      v(middle(0.47) + x * near, 0.47, z * near),
      v(middle(high) + x * open, high, z * open),
    ], 0.006 + roll() * 0.007, roll() * 6, 1.5 + roll() * 3, tones[i % 3], 0.02));
  }
  // Wide leaves: two bent over into loops, and three cut short.
  const loop = (reach: number, high: number, z: number, tone: number) => leaf([
    v(0.002, 0.11, z), v(-reach * 0.75, high * 0.72, z), v(-reach, high - 0.02, z), v(-reach * 0.55, high, z + 0.003), v(-reach * 0.1, high - 0.035, z + 0.008), v(0.012, 0.21, z + 0.011),
  ], 0.018, 0.75, 0.3, tones[tone], 0.6);
  parts.push(
    loop(0.034, 0.36, 0.004, 0), loop(0.03, 0.3, 0.012, 2),
    leaf([v(0, 0.11, 0.008), v(-0.022, 0.2, 0.01), v(-0.046, 0.3, 0.012)], 0.011, 0.3, 0.4, tones[1], 0.9),
    leaf([v(0.004, 0.11, 0.008), v(0.032, 0.24, 0.014), v(0.064, 0.38, 0.012)], 0.022, 0.2, 0.5, tones[0], 0.9),
    leaf([v(0.004, 0.11, -0.006), v(0.026, 0.2, 0.01), v(0.04, 0.305, 0.018)], 0.016, 0.2, 0.6, tones[2], 0.9),
    at(new Mesh(new TorusGeometry(0.0115, 0.0014, 8, 28), ribbon), middle(0.17) - 0.006, 0.17, 0, Math.PI / 2),
  );
  // The satin bow.
  const knot = v(middle(0.47), 0.47, 0.012);
  parts.push(at(new Mesh(new TorusGeometry(0.013, 0.002, 8, 28), ribbon), knot.x, knot.y, 0, Math.PI / 2));
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, x = Math.cos(a), y = Math.sin(a), out = 0.036 + roll() * 0.008;
    parts.push(leaf([
      knot, v(knot.x + x * out * 0.6 - y * 0.01, knot.y + y * out * 0.6 + x * 0.01, 0.026), v(knot.x + x * out, knot.y + y * out, 0.03),
      v(knot.x + x * out * 0.6 + y * 0.01, knot.y + y * out * 0.6 - x * 0.01, 0.036), v(knot.x, knot.y, 0.02),
    ], 0.018, a + 1.5, 0.5, ribbon, 0.5));
  }
  return join(parts);
}

/** The black drawer unit with the awards, the books and the dried leaves on top. */
export function createShelf(): Item {
  const shelf = new Group();
  const top = at(new Group(), 0, HEIGHT, 0);
  const { bible, mastery } = books();
  const glassAwards = awards(), school = certificates();
  shelf.userData = { bible, mastery, plaques: { ...glassAwards, ...school.plaques }, spread: school.spread };
  top.add(...Object.values(glassAwards), bible, mastery, at(driedLeaves(), 0.09, 0, -0.172));
  // The certificates' places are from the floor, not from the top of the unit.
  shelf.add(cabinet(), top, ...Object.values(school.plaques));
  return shelf;
}

/* ---------- coffee ---------- */

/** Clear plastic. It turns denser where it is seen side-on, as real plastic does, so its outline shows on any background. */
function plastic(color: string, opacity: number, edge: number) {
  const material = new MeshStandardMaterial({ color, opacity, transparent: true, depthWrite: false, roughness: 0.08, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `diffuseColor.a = mix(diffuseColor.a, ${edge.toFixed(2)}, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5));\n#include <opaque_fragment>`,
    );
  };
  material.customProgramCacheKey = () => `plastic ${edge}`;
  return material;
}

const turned = (points: number[][], material: Material, around = 64) => new Mesh(new LatheGeometry(corners(points), around), material);

function coaster() {
  const walnut = wood("#56331f", "#22110a", 0.58);
  return join([grained(turned([
    [0, 0], [0.052, 0], [0.0545, 0.0015], [0.055, 0.004], [0.055, 0.0155], [0.0543, 0.0173], [0.0528, 0.018], [0.0492, 0.018], [0.0477, 0.0173], [0.047, 0.0155],
    [0.0468, 0.0085], [0.0455, 0.007], [0, 0.007],
  ], walnut, 72), 0.12)]);
}

/**
 * Iced coffee, nearly finished, on its coaster. `userData.cup` is the cup alone, `userData.fill` pours a new drink in it, `userData.sip` drinks some of it and
 * `userData.pour` moves the level there. Left empty on the coaster for a moment, it fills itself again.
 */
export function createCoffee(): Item {
  const roll = dice(61);
  const clear = plastic("#f4f7f6", 0.09, 0.8), sheer = plastic("#ffffff", 0.2, 0.75), wet = plastic("#ffffff", 0.22, 0.9);
  const milky = paint("#ffffff", 0.2, 0, { vertexColors: true }), foam = paint("#ffffff", 0.5);
  const wall = (y: number) => 0.0315 + y * 0.085, LEFT = 0.037, FULL = 0.104, SIP = 0.02;

  // It passes through the middle of the boss in the lid.
  const straw = new CatmullRomCurve3([new Vector3(-0.019, 0.004, 0.006), new Vector3(0.008, 0.193, -0.0025)]);
  const parts: Mesh[] = [
    new Mesh(new TubeGeometry(straw, 1, 0.0035, 16), sheer),
    new Mesh(new TubeGeometry(straw, 1, 0.0029, 16), sheer),
  ];
  const ice = join([[0.014, 0.012, 0.015], [-0.006, -0.018, 0.016], [0.017, -0.01, 0.012]].map(([x, z, size]) =>
    at(block(size, size * 0.8, size, wet, 0.003, 3), x, 0.001, z, roll() * 0.5, roll() * 3, roll() * 0.5)));
  // How high the ice must stay to lie on the floor of the cup.
  const cubes = (ice.children[0] as Mesh).geometry;
  cubes.computeBoundingBox();
  const grounded = 0.003 - cubes.boundingBox!.min.y;

  // Cup: raised foot, straight wall, two stacking ribs under the rim.
  parts.push(turned([
    [0, 0.0025], [0.024, 0.0025], [0.026, 0.0005], [0.0295, 0], [0.0312, 0.0015], [wall(0.004), 0.004], [wall(0.06), 0.06], [wall(0.108), 0.108],
    [wall(0.108) + 0.0011, 0.1092], [wall(0.112) + 0.0011, 0.1112], [wall(0.113), 0.1125], [wall(0.117), 0.1165], [wall(0.117) + 0.0011, 0.1177],
    [wall(0.12) + 0.0011, 0.1197], [wall(0.121), 0.121], [wall(0.13), 0.13],
  ], clear));
  // Lid: a rolled skirt over the rim, a sunken ring, a flat top and the raised boss for the straw.
  parts.push(turned([
    [0.0432, 0.1265], [0.0446, 0.127], [0.045, 0.1288], [0.0447, 0.1335], [0.0436, 0.1355], [0.0418, 0.136], [0.0402, 0.1352], [0.0394, 0.1332], [0.038, 0.1326],
    [0.0368, 0.1335], [0.0355, 0.1362], [0.034, 0.137], [0.0135, 0.1374], [0.0125, 0.1382], [0.0115, 0.1398], [0.0105, 0.14], [0.0075, 0.1396], [0.0062, 0.1375], [0.0048, 0.137],
  ], clear));
  for (const [radius, y] of [[0.0445, 0.1278], [0.0436, 0.1353], [0.0352, 0.1366]])
    parts.push(at(new Mesh(new TorusGeometry(radius, 0.0005, 6, 64), sheer), 0, y, 0, Math.PI / 2));
  // Moulded ribs across the lid, on both sides of the straw.
  for (const side of [-1, 1]) for (const z of [0.018, 0.022])
    parts.push(at(block(z === 0.018 ? 0.034 : 0.026, 0.0008, 0.0011, sheer, 0.0004), 0, 0.1375, z * side));

  // Condensation: small flattened drops, most of them low where the cup is cold.
  for (let i = 0; i < 170; i++) {
    const angle = roll() * Math.PI * 2, y = 0.006 + 0.096 * roll() ** 1.7, size = 0.0004 + roll() ** 3 * 0.0011;
    const drop = at(new Mesh(new SphereGeometry(size, 7, 5), wet), Math.sin(angle) * wall(y), y, Math.cos(angle) * wall(y), 0, angle);
    drop.scale.set(1, 1.25, 0.5);
    parts.push(drop);
  }

  const body = new Mesh(new BufferGeometry(), milky);
  // A pale line of foam where the coffee meets the cup.
  const ring = new Mesh(new TorusGeometry(wall(LEFT) - 0.0018, 0.0007, 6, 64), foam);
  ring.rotation.x = Math.PI / 2;
  // They show where they touch the cup, so only that ring of them is made.
  const pearl = paint("#1d0f0a", 0.25);
  const pearls = join(Array.from({ length: 78 }, (_, i) => {
    const angle = i * 2.4 + roll() * 0.3, y = 0.009 + (i / 78) * 0.028;
    return at(new Mesh(new SphereGeometry(0.005, 12, 9), pearl), Math.sin(angle) * (wall(y) - 0.0052), y, Math.cos(angle) * (wall(y) - 0.0052));
  }));
  let drink: Drink = "mocha";
  // Less than a film of coffee is not drawn: the cup looks empty.
  const coffeeUpTo = (level: number) => {
    const side = Array.from({ length: 13 }, (_, i) => 0.006 + ((level - 0.006) * i) / 12).map((y) => [wall(y) - 0.001, y]);
    body.geometry.dispose();
    body.geometry = new LatheGeometry(corners([[0, 0.003], [wall(0.003) - 0.0025, 0.003], ...side, [wall(level) - 0.0025, level - 0.0006], [0, level - 0.0008]]), 64);
    const spots = body.geometry.attributes.position, colors = new Float32Array(spots.count * 3);
    const { low, high } = DRINKS[drink], [bottom, top, mixed] = [new Color(low), new Color(high), new Color()];
    for (let i = 0; i < spots.count; i++) mixed.lerpColors(bottom, top, MathUtils.smoothstep(spots.getY(i) / level, 0.15, 0.85)).toArray(colors, i * 3);
    body.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    foam.color.set(DRINKS[drink].foam);
    const wider = wall(level) / wall(LEFT);
    ring.scale.set(wider, wider, 1);
    ring.position.y = level - 0.0003;
  };
  const rise = (level: number) => {
    body.visible = ring.visible = level >= 0.007;
    pearls.visible = body.visible && drink === "boba";
    if (body.visible) coffeeUpTo(level);
    const wider = wall(level) / wall(LEFT);
    ice.scale.set(wider, 1, wider);
    ice.position.y = Math.max(level, grounded);
  };
  rise(LEFT);

  const cup = at(twoPass(join(parts)).add(body, ring, twoPass(ice), pearls), 0, 0.007, 0, 0, -2.65), coffee: Item = new Group();
  coffee.add(coaster(), cup);
  coffee.userData.cup = cup;
  // The level shown, the change that is running (done at 1) and how long it has stood empty on the coaster.
  let level = LEFT, change = { from: LEFT, to: LEFT, done: 1 }, dry = 0;
  const fill = (next: Drink) => { [drink, change, dry] = [next, { from: 0.01, to: FULL, done: 0 }, 0]; };
  coffee.userData.fill = fill;
  coffee.userData.sip = () => {
    const filling = change.done < 1 && change.to > change.from; // a new drink pours in to the end
    if (level > 0 && !filling) change = { from: level, to: level - SIP < 0.008 ? 0 : level - SIP, done: 0 };
  };
  coffee.userData.pour = (seconds: number, onCoaster: boolean) => {
    const { from, to, done } = change;
    if (done < 1) {
      change.done = Math.min(1, done + seconds / (to > from ? 3 : 1.6));
      level = MathUtils.lerp(from, to, MathUtils.smoothstep(change.done, 0, 1));
      rise(level);
    } else if (level === 0 && onCoaster && (dry += seconds) >= 2.5) fill(drink);
  };
  return coffee;
}
