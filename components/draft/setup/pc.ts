import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, MathUtils,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, RepeatWrapping, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type Material, type Object3D,
} from "three";
import { BEAT } from "@/components/draft/deskApps";
import { prefersReducedMotion } from "@/lib/utils";
import { at, block, join, paint, picture, type Item } from "./kit";
import { addLedColor, lit } from "./rgb";

/* ASUS TUF Gaming GT502: a glass room on the left (-x), a closed one for power supply and cables on the right,
   and a sunk strip with the ports between them that runs over the lid. TOP is the flat lid, only the straps rise above it. */
const LEFT = -0.1425, RIGHT = 0.1425, BACK = -0.2235, FRONT = 0.225, TOP = 0.412;
const STRIP = [0.0485, 0.0705], FLOOR = 0.052, TRAY = 0.036;

type Spot = { x: number; y: number; z: number; turnX: number; turnY: number };
const FANS: Spot[] = [
  ...[0.132, 0.009, -0.114].map((z) => ({ x: -0.0735, y: FLOOR + 0.0135, z, turnX: -Math.PI / 2, turnY: 0 })),
  ...[0.334, 0.212].map((y) => ({ x: TRAY - 0.0145, y, z: 0.153, turnX: 0, turnY: -Math.PI / 2 })),
  { x: -0.0735, y: 0.287, z: BACK + 0.0145, turnX: 0, turnY: 0 },
];

const small = (width: number, height: number, depth: number, material: Material) => new Mesh(new BoxGeometry(width, height, depth), material);
const soft = (width: number, height: number, depth: number, material: Material, radius = 0.001) => block(width, height, depth, material, radius, 1);
const rod = (radius: number, length: number, material: Material, sides = 16) => new Mesh(new CylinderGeometry(radius, radius, length, sides), material);
const hose = (points: number[][], radius: number, material: Material, steps = 18, sides = 6) =>
  new Mesh(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), steps, radius, sides), material);

/** A flat plate in the xy plane, `depth` thick towards +z, with holes cut out. */
function plate(outline: number[][], holes: Path[], depth: number, material: Material, bevel = 0) {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
  shape.holes.push(...holes);
  return new Mesh(new ExtrudeGeometry(shape, {
    depth, curveSegments: 20, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1,
  }), material);
}
const corners = (x0: number, y0: number, x1: number, y1: number, cut = 0) => cut
  ? [[x0 + cut, y0], [x1 - cut, y0], [x1, y0 + cut], [x1, y1 - cut], [x1 - cut, y1], [x0 + cut, y1], [x0, y1 - cut], [x0, y0 + cut]]
  : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const gap = (...box: [number, number, number, number, number?]) => new Path(corners(...box).map(([x, y]) => new Vector2(x, y)));
const roundGap = (x: number, y: number, radius: number) => new Path().absarc(x, y, radius, 0, Math.PI * 2);

/** Flat faces between rectangular rings, for the folded steel edges. Each ring is [x0, x1, z0, z1, y], from top to bottom. */
function folded(rings: number[][], material: Material) {
  const spots: number[] = [];
  const ring = ([x0, x1, z0, z1, y]: number[]) => corners(x0, z0, x1, z1, 0.004).map(([x, z]) => [x, y, z]);
  for (let i = 1; i < rings.length; i++) {
    const high = ring(rings[i - 1]), low = ring(rings[i]);
    high.forEach((a, j) => {
      const k = (j + 1) % high.length;
      spots.push(...a, ...high[k], ...low[k], ...a, ...low[k], ...low[j]);
    });
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(spots, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(new Float32Array((spots.length / 3) * 2), 2));
  shape.computeVertexNormals();
  return new Mesh(shape, material);
}

/** Makes a material catch the coloured light of the fans: worked out per pixel from where the fans are, instead of six real lights. */
function catchLight(material: MeshStandardMaterial, power: { value: number }) {
  const line = (numbers: number[]) => `vec3(${numbers.map((number) => number.toFixed(4)).join()})`;
  const lamps = FANS.map(({ x, y, z, turnX, turnY }) => {
    const facing = turnX ? [0, 1, 0] : turnY ? [-1, 0, 0] : [0, 0, 1];
    return `lit += fanLight(${line([x, y, z])}, ${line(facing)});`;
  }).join("\n");
  material.onBeforeCompile = (shader) => {
    addLedColor(shader);
    shader.uniforms.fanPower = power;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;\nvarying vec3 vSide;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;\nvSide = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float fanPower; varying vec3 vSpot; varying vec3 vSide;
        float fanLight(vec3 fan, vec3 facing) {
          vec3 way = fan + facing * 0.014 - vSpot;
          float far = dot(way, way);
          way /= sqrt(far + 1e-6);
          float side = max(dot(normalize(vSide) * (gl_FrontFacing ? 1. : -1.), way), 0.);
          return (side + 0.14) * (max(dot(-way, facing), 0.) + 0.12) * 0.03 / (far + 0.004);
        }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float lit = 0.;
        ${lamps}
        totalEmissiveRadiance += ledAt(vPlace) * lit * fanPower * (diffuseColor.rgb + 0.035);`);
  };
  return material;
}

/** A light whose colours also change along the part itself: across a few centimetres the room's rainbow is nearly one colour.
    `spread` is how many metres of the room's rainbow one metre of the part covers, along each axis. */
function gradient(color: string, ...spread: [number, number, number]) {
  const material = new MeshStandardMaterial({ color, roughness: 0.4, emissive: "#ffffff" });
  material.onBeforeCompile = (shader) => {
    addLedColor(shader);
    shader.uniforms.spread = { value: new Vector3(...spread) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec3 spread; varying float vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = dot(position, spread);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vAlong;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= ledAt(vPlace + vec3(vAlong, 0., 0.));");
  };
  return material;
}

/** Everything of a fan that stands still. It blows towards +z. */
function fanBody(frame: Material, light: Material, haze: Material) {
  const lines = [-1, 1].flatMap((side) => [
    at(small(0.0017, 0.05, 0.001, light), side * 0.0565, 0, 0.0131),
    ...[-1, 1].map((end) => at(small(0.0017, 0.034, 0.001, light), side * 0.0457, end * 0.0368, 0.0131, 0, 0, side * end * 0.698)),
    // the ribbed light bar along the outside of the frame
    ...[-0.007, 0, 0.007].map((z) => at(small(0.0012, 0.088, 0.0042, light), side * 0.0603, 0, z)),
  ]);
  // a glow behind the blades fills the gaps, so the whole disc shines like frosted plastic
  const glow = at(new Mesh(new PlaneGeometry(0.114, 0.114), haze), 0, 0, -0.0055);
  const struts = [0, 1, 2].map((i) => at(small(0.004, 0.11, 0.003, frame), 0, 0, -0.011, 0, 0, (i * Math.PI) / 3));
  const screws = [-1, 1].flatMap((x) => [-1, 1].map((y) => at(rod(0.0028, 0.001, frame, 8), x * 0.0525, y * 0.0525, 0.0131, Math.PI / 2)));
  return [at(plate(corners(-0.06, -0.06, 0.06, 0.06, 0.004), [roundGap(0, 0, 0.0565)], 0.025, frame), 0, 0, -0.0125), at(rod(0.02, 0.002, frame), 0, 0, -0.0105, Math.PI / 2), ...lines, ...struts, ...screws, glow];
}

/** Flat mirror hub and seven swept blades in one shape. The u of the texture is the distance from the middle. */
function rotorShape() {
  const spots: number[] = [], uvs: number[] = [];
  const point = (blade: number, across: number, out: number) => {
    const radius = 0.0197 + out * 0.0358, angle = ((blade + across * 0.93) * Math.PI * 2) / 7 - out * out * 0.75;
    spots.push(Math.cos(angle) * radius, Math.sin(angle) * radius, (across - 0.5) * 0.011 + Math.sin(across * Math.PI) * 0.002);
    uvs.push(radius / 0.06, across);
  };
  for (let blade = 0; blade < 7; blade++) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++)
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) point(blade, (i + a) / 7, (j + b) / 4);
  const blades = new BufferGeometry();
  blades.setAttribute("position", new Float32BufferAttribute(spots, 3));
  blades.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  blades.computeVertexNormals();
  const hub = new LatheGeometry([[0.0001, 0.0085], [0.0182, 0.0085], [0.0198, 0.007], [0.0198, -0.009]].map(([x, y]) => new Vector2(x, y)), 32);
  const place = hub.attributes.position, uv = hub.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, Math.hypot(place.getX(i), place.getZ(i)) / 0.06);
  hub.rotateX(Math.PI / 2);
  const material = paint("#000000");
  return (join([new Mesh(blades, material), new Mesh(hub, material)]).children[0] as Mesh).geometry;
}

/** Model in millimetres, facing +z, with the dance pivot under the soles. */
function bear() {
  const own = (color: string, roughness = 0.65, metalness = 0) =>
    paint(color, roughness, metalness, { emissive: color, emissiveIntensity: 0.28 });
  const fur = own("#995b30"), honey = own("#e0aa70"), cocoa = own("#49291c", 0.35);
  const ivory = own("#fff8e9"), ink = own("#17131a", 0.18), gold = own("#ffc349", 0.28, 0.68);
  const wool = own("#647071"), denim = own("#275477"), blue = own("#009bc6"), ice = own("#b6d4e4");
  const pink = own("#ed527e");
  const figure = new Group();
  function oval(m: Material, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    const part = at(new Mesh(new SphereGeometry(1, 16, 12), m), x, y, z, 0, 0, tilt);
    part.scale.set(w, h, d);
    return part;
  }
  function profile(m: Material, depth: number, rows: number[][]) {
    const part = new Mesh(new LatheGeometry(rows.map(([y, r]) => new Vector2(r, y)), 32), m);
    part.scale.z = depth;
    return part;
  }
  figure.add(
    profile(fur, 0.78, [[77,0],[78,13],[81,23],[86,31],[92,35],[99,36],[108,34],[119,30],[128,24],[135,16],[138,9],[139,0]]),
    oval(honey, 0, 94, 25, 18, 14.5, 8),
    oval(cocoa, 0, 104, 31, 5.6, 3.3, 2.7),
    oval(denim, 0, 35, 0, 18, 11, 13),
    profile(wool, 0.8, [[37,0],[37,17],[39,20],[44,21],[65,19],[75,17],[81,12],[81,0]]),
    profile(ivory, 0.8, [[38,19],[39,20.4],[40,20.5]]),
    hose([[0,39,16],[0,47,16.8],[0,65,15.3],[0,78,12]], 0.65, ivory),
    oval(ink, 0, 76, 11, 8, 9, 3),
    oval(gold, 0, 60, 17, 2.5, 3.4, 1.3),
  );
  for (const y of [43, 49, 55, 65]) figure.add(oval(ivory, 2, y, y === 65 ? 15.3 : 16.5, 1, 1, 0.8));
  // Raised chenille letter follows the slope of the jacket.
  const letter = [[-4,5,0],[-4,-2,0],[-3,-4,0],[0,-5,0],[3,-4,0],[4,-2,0],[4,5,0]];
  figure.add(at(new Group().add(hose(letter, 2, denim), hose(letter, 1.35, blue).translateZ(1)), 10, 59, 14, 0, 0.43));
  for (const s of [-1, 1]) {
    const eye = at(new Group(), s * 17, 115, 21.3, -0.24, s * 0.43, s * 0.32);
    eye.add(
      oval(ivory, 0, 0, 0, 9, 14, 3.6), oval(ink, -s, 0, 2.2, 6, 10.6, 2.6),
      oval(pink, -s * 3, 1, 4.6, 1.65, 4.3, 0.6), oval(gold, s, 5, 4.4, 1.5, 3, 0.6),
      oval(ice, s, -4, 4.6, 1.8, 3, 0.6), oval(ivory, -2, 6, 4.6, 1, 1.5, 0.6),
    );
    const arm = at(new Group(), s * 23, 62, 0, -0.15, 0, s * 0.37);
    arm.add(
      oval(ivory, 0, 0, 0, 7.6, 18, 8),
      at(rod(6.6, 4, denim), 0, -14, 0), at(rod(6.7, 1, blue), 0, -14, 0),
      oval(fur, 0, -19, 0, 6, 6, 6), oval(fur, -3 * s, -18, 4, 3, 4, 3),
    );
    figure.add(eye, arm,
      oval(fur, s * 25, 130, 0, 7, 7.5, 5), oval(honey, s * 25, 130, 3.5, 4.9, 5.2, 2),
      hose([[s*10,80,10],[s*7,73,14],[0,62,17]], 1.25, gold),
      hose([[s*16,51,11],[s*11,44,14.7]], 1.25, ivory),
      oval(denim, s*10, 25, 0, 9.4, 15, 10),
      oval(ice, s*10, 10, 4, 9.4, 9.8, 14),
      at(block(19, 4, 29, ivory, 1.9, 3), s*10, 2, 4),
      oval(ivory, s*10, 7, 12, 9, 5, 6.8),
      oval(ice, s*10, 8, 12, 8, 4.7, 6.3),
      at(rod(9.2, 2, ivory), s*10, 17, 0),
    );
    for (let i = 0; i < 3; i++) {
      const y = 13 + i * 2, z = 14 - i * 2;
      figure.add(hose([[s*10-5,y,z-1],[s*10,y+0.5,z+1],[s*10+5,y,z-1]], 0.7, ivory, 6));
    }
  }
  figure.rotation.y = -Math.PI / 2;
  figure.scale.setScalar(0.001);
  return [figure];
}

export function createPc(): Item {
  const power = { value: 1 };
  const shell = paint("#1d1e21", 0.48, 0.25, { side: DoubleSide });
  const inner = catchLight(paint("#17181a", 0.55, 0.2, { side: DoubleSide }), power);
  const plastic = catchLight(paint("#101113", 0.42), power);
  const steel = catchLight(paint("#6d7276", 0.38, 0.75), power);
  const steelDark = catchLight(paint("#1e2022", 0.42, 0.5), power);
  const sleeve = catchLight(paint("#1c1e20", 0.7), power);
  const chrome = paint("#d5d7da", 0.16, 1);
  const cloth = paint("#141416", 0.95);
  const hole = paint("#050506", 0.9);
  const metal = paint("#84878b", 0.4, 0.8);
  const glass = new MeshStandardMaterial({ color: "#070b0a", transparent: true, opacity: 0.2, roughness: 0.03, depthWrite: false });
  const light = lit(new MeshStandardMaterial({ color: "#303030", roughness: 0.4, emissive: "#ffffff" }));
  const logo = gradient("#5a5d61", 18, 0, 18), memory = gradient("#303030", 0, -16, 0);
  const spin = lit(new MeshStandardMaterial({
    color: "#2a2a2a", roughness: 0.55, transparent: true, opacity: 0.88, side: DoubleSide, forceSinglePass: true, emissive: "#ffffff",
    emissiveMap: picture(512, 4, (pen, width, height) => {
      const shade = pen.createLinearGradient(0, 0, width, 0);
      // stops are distances from the middle: the mirror hub repeats its light ring inwards, then come the frosted blades
      const rings = [[0, "#181818"], [0.13, "#181818"], [0.135, "#6b6b6b"], [0.15, "#242424"], [0.185, "#2a2a2a"], [0.19, "#a8a8a8"], [0.21, "#303030"], [0.25, "#3a3a3a"], [0.255, "#e8e8e8"], [0.29, "#f2f2f2"], [0.33, "#ffffff"], [0.38, "#e5e5e5"], [0.65, "#d0d0d0"], [0.93, "#b0b0b0"]] as const;
      for (const [stop, color] of rings) shade.addColorStop(stop, color);
      pen.fillStyle = shade;
      pen.fillRect(0, 0, width, height);
    }),
  }));
  const haze = lit(new MeshBasicMaterial({
    color: "#cccccc", transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false,
    map: picture(128, 128, (pen) => {
      const shade = pen.createRadialGradient(64, 64, 18, 64, 64, 64);
      shade.addColorStop(0, "#000");
      shade.addColorStop(0.1, "#fff");
      shade.addColorStop(0.8, "#999");
      shade.addColorStop(1, "#000");
      pen.fillStyle = shade;
      pen.fillRect(0, 0, 128, 128);
    }),
  }));

  // One tile of the punched steel: a hole in the middle and a quarter in each corner. The holes stay dark when far away.
  const PITCH = 0.0065;
  const punched = paint("#ffffff", 0.5, 0.25, {
    alphaTest: 0.55, side: DoubleSide,
    map: picture(64, 112, (pen, width, height) => {
      pen.fillStyle = "#212225";
      pen.fillRect(0, 0, width, height);
      pen.globalCompositeOperation = "destination-out";
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) {
        pen.beginPath();
        pen.arc(x * width, y * height, 20, 0, Math.PI * 2);
        pen.fill();
      }
    }),
  });
  punched.map!.wrapS = punched.map!.wrapT = RepeatWrapping;
  const mesh = (width: number, height: number, pitch = PITCH) => {
    const sheet = new PlaneGeometry(width, height), uv = sheet.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / pitch, (uv.getY(i) * height) / (pitch * 1.732));
    return new Mesh(sheet, punched);
  };

  // All lettering in one picture: 2 columns of 8 cells, each text stretched to fill its cell.
  const TEXTS = [
    ["GEFORCE RTX", "#c9ced0"], ["TUF GAMING", "#c9ced0"], ["TUF GAMING", "#2c2d31"], ["TUF", "#5a5d61"], ["502", "#5a5d61"], ["HDD", "#5a5d61"],
    ["PSU", "#5a5d61"], ["G.SKILL", "#c9ced0"], ["TUF GAMING ////", "#8b8f93"], ["ASUS CASE", "#a9adb0"], ["GOT YOUR BACK", "#7b7f83"], ["Z790-PRO WIFI", "#7b7f83"],
  ] as const;
  type Text = (typeof TEXTS)[number][0];
  const words = paint("#ffffff", 0.5, 0, {
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: picture(1024, 512, (pen) => {
      pen.font = "900 80px 'Arial Narrow', Arial, sans-serif";
      TEXTS.forEach(([text, color], i) => {
        pen.setTransform(500 / pen.measureText(text).width, 0, 0, 1, (i % 2) * 512 + 6, Math.floor(i / 2) * 64 + 61);
        pen.fillStyle = color;
        pen.fillText(text, 0, 0);
      });
    }),
  });
  const word = (text: Text, width: number, height: number, dark = false) => {
    const cell = TEXTS.findIndex((one) => one[0] === text) + (dark ? 1 : 0);
    const sheet = new PlaneGeometry(width, height), uv = sheet.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((cell % 2) + uv.getX(i)) / 2, 1 - (Math.floor(cell / 2) + 1 - uv.getY(i)) / 8);
    return new Mesh(sheet, words);
  };

  const parts: Object3D[] = [];
  const add = (...more: Object3D[]) => void parts.push(...more);
  const flat = -Math.PI / 2, left = -Math.PI / 2;

  /* The four slanted bars of the TUF logo, flat in the xy plane around the origin. */
  const tufMark = () => [[-0.0105, 0.003, 0.012], [-0.0035, -0.0015, 0.018], [0.0035, -0.0015, 0.018], [0.0105, 0.003, 0.012]].map(([x, y, tall]) => {
    const lean = x < 0 ? -0.003 : 0.003;
    return at(plate([[-0.0028, -tall / 2 - lean / 2], [0.0028, -tall / 2 + lean / 2], [0.0028, tall / 2 + lean / 2], [-0.0028, tall / 2 - lean / 2]], [], 0.0006, logo), x, y, 0);
  });

  /* Shell */
  const EDGE = 0.014, SLOPE = 0.018, GLASS = [0.052, 0.386];
  const [stripLeft, stripRight] = STRIP, face = FRONT - 0.002;
  const lidPart = (x0: number, x1: number, slopeLeft: number, slopeRight: number) => [
    [x0 + slopeLeft, x1 - slopeRight, BACK + EDGE, FRONT - EDGE, TOP], [x0, x1, BACK, FRONT, TOP - SLOPE],
  ];
  const foot = (x0: number, x1: number, sunk = 0) => [
    [x0, x1, BACK + sunk, FRONT - sunk, 0.036], [x0, x1, BACK + 0.008, FRONT - 0.008, 0.022],
  ];
  add(
    folded([...lidPart(LEFT, stripLeft, EDGE, 0), [LEFT, stripLeft, BACK, FRONT, GLASS[1]]], shell),
    folded([[LEFT, stripLeft, BACK, FRONT, GLASS[0]], ...foot(LEFT, stripLeft)], shell),
    folded([...lidPart(stripRight, RIGHT, 0, EDGE), ...foot(stripRight, RIGHT)], shell),
    // the sunk strip, 2 mm deeper than its neighbours
    folded([[stripLeft - 0.002, stripRight + 0.002, BACK + EDGE, face - EDGE, TOP - 0.002], [stripLeft - 0.002, stripRight + 0.002, BACK, face, TOP - SLOPE - 0.002], ...foot(stripLeft - 0.002, stripRight + 0.002, 0.002)], hole),
    at(small(0.024, 0.0005, 0.42, shell), 0.0595, TOP - 0.0022, 0),
    // lid with the opening for the punched steel, and the closed part right of the strip (y is -z before it is laid flat)
    at(plate(corners(LEFT + EDGE, -FRONT + EDGE, stripLeft, -BACK - EDGE, 0.004), [gap(-0.114, -0.192, 0.036, 0.19, 0.004)], 0.002, shell), 0, TOP - 0.002, 0, flat),
    at(plate(corners(stripRight, -FRONT + EDGE, RIGHT - EDGE, -BACK - EDGE, 0.004), [], 0.002, shell), 0, TOP - 0.002, 0, flat),
    ...[0.0003, 0.0013].map((down) => at(mesh(0.152, 0.384), -0.039, TOP - down, 0.001, flat)),
    at(small(0.268, 0.002, 0.43, shell), 0, 0.024, 0),
  );
  // feet: folded steel, open from front to back
  for (const x of [-0.108, 0.108]) for (const z of [-0.158, 0.158]) add(
    at(plate([[-0.019, 0], [0.019, 0], [0.028, 0.0235], [-0.028, 0.0235]], [new Path([[-0.0165, 0.0035], [-0.023, 0.021], [0.023, 0.021], [0.0165, 0.0035]].map(([a, b]) => new Vector2(a, b)))], 0.064, shell), x, 0, z - 0.032),
  );

  // glass over a black printed border: narrow on the long side, wide at the front
  const glassHeight = GLASS[1] - GLASS[0] - 0.002, glassMiddle = (GLASS[0] + GLASS[1]) / 2;
  add(
    at(soft(0.189, glassHeight, 0.003, glass, 0.0008), -0.047, glassMiddle, FRONT - 0.002),
    at(plate(corners(-0.1405, 0.052, 0.048, 0.386), [gap(-0.122, 0.066, 0.036, 0.36, 0.0015)], 0.0015, hole), 0, 0, FRONT - 0.0056),
    at(soft(0.444, glassHeight, 0.003, glass, 0.0008), LEFT + 0.002, glassMiddle, 0.0005, 0, left),
    at(plate(corners(-0.222, 0.052, 0.2195, 0.386), [gap(-0.211, 0.06, 0.206, 0.374, 0.0015)], 0.0015, hole), LEFT + 0.0056, 0, 0, 0, left),
  );

  // buttons and ports on the strip, from the top down
  const port = 0.0595;
  add(
    at(soft(0.0105, 0.0105, 0.002, shell, 0.0008), port, 0.362, face + 0.0004), at(new Mesh(new TorusGeometry(0.0022, 0.0004, 4, 14, 5), metal), port, 0.362, face + 0.0015, 0, 0, 2.2),
    at(soft(0.0075, 0.0075, 0.002, shell, 0.0008), port, 0.3445, face + 0.0004),
    ...[0.325, 0.298].flatMap((y) => [
      at(small(0.0078, 0.0152, 0.002, metal), port, y, face - 0.0002), at(small(0.0062, 0.0136, 0.002, hole), port, y, face + 0.0001), at(small(0.002, 0.012, 0.002, metal), port + 0.0015, y, face + 0.0004),
    ]),
    at(soft(0.0105, 0.0105, 0.002, shell, 0.0008), port, 0.278, face + 0.0004),
    at(soft(0.0044, 0.0104, 0.002, metal, 0.0018), port, 0.259, face - 0.0002), at(soft(0.0028, 0.0086, 0.002, hole, 0.0012), port, 0.259, face + 0.0001),
    at(new Mesh(new TorusGeometry(0.0028, 0.0008, 6, 14), metal), port, 0.241, face), at(rod(0.0022, 0.002, hole, 12), port, 0.241, face - 0.0004, Math.PI / 2),
  );
  // pressed lettering and an angular mark on the closed part of the front
  add(at(word("TUF GAMING", 0.186, 0.0235, true), 0.096, 0.279, FRONT + 0.0003, 0, 0, Math.PI / 2));
  add(...tufMark().map((bar) => at(bar, 0.107 + bar.position.x, 0.072 + bar.position.y, FRONT)));

  // three framed vents and lettering on the closed right side; seen from there, x runs to the back
  const vent = (outline: number[][], x0: number, y0: number, x1: number, y1: number) => add(
    at(plate(outline, [gap(x0 + 0.01, y0 + 0.01, x1 - 0.01, y1 - 0.01, 0.003)], 0.0015, shell, 0.0006), RIGHT, 0, 0, 0, -left),
    at(small(x1 - x0 - 0.018, y1 - y0 - 0.018, 0.0004, hole), RIGHT + 0.0003, (y0 + y1) / 2, -(x0 + x1) / 2, 0, -left),
    at(mesh(x1 - x0 - 0.018, y1 - y0 - 0.018), RIGHT + 0.0011, (y0 + y1) / 2, -(x0 + x1) / 2, 0, -left),
  );
  vent([[-0.171, 0.235], [0.19, 0.235], [0.19, 0.367], [-0.152, 0.367], [-0.171, 0.348]], -0.171, 0.235, 0.19, 0.367);
  vent([[-0.167, 0.067], [-0.056, 0.067], [-0.041, 0.082], [-0.041, 0.213], [-0.167, 0.213]], -0.167, 0.067, -0.041, 0.213);
  vent([[-0.0085, 0.067], [0.181, 0.067], [0.181, 0.178], [-0.0085, 0.178]], -0.0085, 0.067, 0.181, 0.178);
  add(
    at(word("TUF", 0.108, 0.041), RIGHT + 0.0003, 0.2065, -0.127, 0, -left), at(word("502", 0.056, 0.022), RIGHT + 0.0003, 0.2085, -0.034, 0, -left),
    ...([["HDD", 0.13], ["PSU", -0.029]] as const).flatMap(([text, z]) => [at(small(0.052, 0.03, 0.001, shell), RIGHT + 0.0012, 0.0915, z, 0, -left), at(word(text, 0.044, 0.02), RIGHT + 0.0019, 0.0925, z, 0, -left)]),
  );

  // fabric carrying straps around chrome hoops, one in front and one behind
  for (const z of [0.163, -0.163]) {
    for (const x of [-0.122, 0.122]) add(hose([[x, TOP - 0.004, z - 0.032], [x, TOP + 0.013, z - 0.032], [x, TOP + 0.019, z - 0.026], [x, TOP + 0.019, z], [x, TOP + 0.019, z + 0.026], [x, TOP + 0.013, z + 0.032], [x, TOP - 0.004, z + 0.032]], 0.0021, chrome, 22, 6));
    add(at(soft(0.253, 0.0105, 0.05, cloth, 0.005), 0, TOP + 0.0215, z), at(soft(0.135, 0.004, 0.049, cloth, 0.0018), 0.056, TOP + 0.0285, z), at(word("TUF GAMING ////", 0.054, 0.012), 0.088, TOP + 0.0308, z + 0.008, flat));
  }

  /* Back, only seen when someone walks around it */
  const wall = BACK - 0.0016;
  add(
    at(plate(corners(-0.1405, 0.04, 0.1405, 0.389), [gap(-0.129, 0.232, -0.018, 0.342, 0.008), gap(-0.13, 0.354, 0.036, 0.38, 0.004), gap(-0.009, 0.199, 0.036, 0.346), gap(-0.076, 0.041, 0.029, 0.184)], 0.0015, inner), 0, 0, wall),
    at(mesh(0.115, 0.114, 0.0095), -0.0735, 0.287, wall + 0.0018), at(mesh(0.17, 0.03, 0.0095), -0.047, 0.367, wall + 0.0018),
    at(small(0.045, 0.147, 0.002, metal), 0.0135, 0.2725, wall + 0.002),
    ...[0.2085, 0.2205, 0.2385, 0.2505, 0.2685].flatMap((y, i) => [0.0025, 0.022].map((x) => at(small(0.0135, 0.0062, 0.003, i % 2 ? steel : hole), x, y, wall + 0.0015))),
    at(small(0.016, 0.0135, 0.003, hole), 0.0045, 0.2865, wall + 0.0015), at(small(0.015, 0.006, 0.003, hole), 0.0045, 0.3065, wall + 0.0015),
    ...[0.317, 0.329, 0.34].flatMap((y) => [0.0015, 0.0145].map((x) => at(rod(0.0036, 0.003, hole, 12), x, y, wall + 0.0015, Math.PI / 2))),
    at(small(0.0035, 0.336, 0.005, shell), LEFT + 0.0015, 0.219, BACK - 0.0005),
    // cover over the slot screws
    at(soft(0.02, 0.146, 0.006, shell), -0.092, 0.112, wall - 0.002),
  );
  for (let slot = 0; slot < 7; slot++) {
    const y = 0.1725 - slot * 0.0203, card = slot === 0 || slot === 1;
    add(at(small(0.105, 0.0183, 0.0014, card ? metal : inner), -0.0235, y, wall + 0.0008));
    if (slot === 0) add(...[-0.066, -0.043, -0.02, 0.003].map((x) => at(small(0.0165, 0.0062, 0.002, hole), x, y, wall + 0.0004)));
    else add(at(mesh(0.084, 0.0112, 0.0055), -0.022, y, wall - 0.0001, 0, Math.PI), at(small(0.084, 0.0112, 0.0006, hole), -0.022, y, wall + 0.0004));
  }
  add(
    // the tall vent of the cable room, and the power supply below it
    at(small(0.072, 0.178, 0.0006, hole), 0.084, 0.271, wall - 0.0002), at(mesh(0.072, 0.178, 0.0095), 0.084, 0.271, wall - 0.001, 0, Math.PI),
    at(soft(0.086, 0.124, 0.002, plastic, 0.0008), 0.084, 0.112, wall - 0.0005), at(small(0.076, 0.076, 0.001, hole), 0.084, 0.13, wall - 0.0015), at(mesh(0.076, 0.076), 0.084, 0.13, wall - 0.0024, 0, Math.PI),
    at(soft(0.028, 0.02, 0.003, plastic), 0.066, 0.074, wall - 0.002), at(small(0.02, 0.013, 0.001, hole), 0.066, 0.074, wall - 0.0038),
    ...[-0.005, 0, 0.005].map((x) => at(small(0.0014, 0.005, 0.001, chrome), 0.066 + x, 0.074 + (x ? -0.002 : 0.002), wall - 0.0045)), at(soft(0.01, 0.016, 0.005, hole), 0.105, 0.074, wall - 0.003),
    ...[0.046, 0.122].flatMap((x) => [0.055, 0.169].map((y) => at(rod(0.0028, 0.002, chrome, 8), x, y, wall - 0.002, Math.PI / 2))),
    at(word("ASUS CASE", 0.036, 0.007), 0.084, 0.0445, wall - 0.0003, 0, Math.PI),
  );

  /* Inside: floor, tray and the cover of the cable room */
  add(at(small(0.186, 0.003, 0.442, inner), -0.0465, FLOOR - 0.0015, 0), at(small(0.003, 0.338, 0.442, inner), TRAY + 0.0015, 0.22, 0), at(small(0.013, 0.338, 0.003, inner), 0.0425, 0.22, 0.219));
  // ribbed cable covers beside the board
  for (const [y, tall] of [[0.302, 0.15], [0.144, 0.15]]) {
    add(at(plate(corners(-0.024, -tall / 2, 0.024, tall / 2, 0.012), [], 0.004, plastic, 0.001), TRAY, y, 0.061, 0, left), at(small(0.001, tall - 0.03, 0.026, hole), TRAY - 0.0048, y, 0.061));
    for (let i = 0; i < 7; i++) add(at(small(0.0014, 0.0022, 0.026, plastic), TRAY - 0.0058, y + (i - 3) * 0.0165, 0.061));
  }
  // slotted plate over the lowest, empty fan place
  add(at(soft(0.005, 0.088, 0.116, plastic, 0.002), TRAY - 0.0025, 0.1, 0.153));
  for (let i = 0; i < 6; i++) add(at(small(0.0012, 0.058, 0.004, hole), TRAY - 0.0052, 0.1, 0.126 + i * 0.011));

  /* Motherboard, facing left */
  const board = TRAY - 0.007, BOARD = 0.2095;
  add(at(small(0.0018, 0.305, 0.244, plastic), board, BOARD, -0.093));
  const onBoard = (part: Mesh, y: number, z: number, height: number) => at(part, board - 0.001 - height / 2, y, z);
  const onCover = (part: Mesh, y: number, z: number, height: number, turn = 0) => at(part, board - 0.0013 - height, y, z, 0, left, turn);
  // chunky black coolers around the processor
  for (let i = 0; i < 5; i++) add(onBoard(soft(0.03, 0.0235, 0.036, steelDark, 0.0015), 0.334 - i * 0.0258, -0.166, 0.03));
  for (let i = 0; i < 4; i++) add(onBoard(soft(0.024, 0.021, 0.0255, steelDark, 0.0015), 0.3465, -0.131 + i * 0.0275, 0.024));
  add(
    at(plate([[-0.215, 0.198], [-0.197, 0.198], [-0.187, 0.21], [-0.187, 0.35], [-0.197, 0.362], [-0.215, 0.362]], [], 0.034, plastic, 0.001), board, 0, 0, 0, left),
    onCover(word("TUF GAMING", 0.082, 0.0105), 0.249, -0.2055, 0.036, Math.PI / 2), onCover(word("GOT YOUR BACK", 0.056, 0.0055), 0.325, -0.2055, 0.036, Math.PI / 2),
    onBoard(soft(0.009, 0.02, 0.115, steelDark, 0.002), 0.1905, -0.105, 0.009), onBoard(soft(0.009, 0.021, 0.18, steelDark, 0.002), 0.0885, -0.07, 0.009),
    onBoard(soft(0.01, 0.062, 0.058, steelDark, 0.003), 0.132, -0.015, 0.01), onCover(word("Z790-PRO WIFI", 0.044, 0.006), 0.132, -0.015, 0.01),
  );
  for (const y of [0.16, 0.112, 0.07]) add(onBoard(small(0.009, 0.0068, 0.089, plastic), y, -0.125, 0.009));
  // four memory slots, two sticks
  for (const [i, z] of [-0.0365, -0.027, -0.0175, -0.008].entries()) {
    add(onBoard(small(0.006, 0.142, 0.0062, plastic), 0.2775, z, 0.006));
    if (i % 2) add(onBoard(soft(0.042, 0.133, 0.0058, plastic, 0.0014), 0.2775, z, 0.042), onBoard(soft(0.036, 0.12, 0.0068, steelDark, 0.0014), 0.2775, z, 0.034), at(word("G.SKILL", 0.045, 0.01), board - 0.024, 0.2775, z + 0.0037, 0, 0, Math.PI / 2));
    if (i % 2) add(onBoard(small(0.004, 0.133, 0.0058, memory), 0.2775, z, 0.004).translateX(-0.042)); // light bar along the outer edge
  }
  for (let i = 0; i < 9; i++) add(onBoard(rod(0.0032, 0.009, steel, 8), 0.2085 + (i % 3) * 0.006, -0.055 - i * 0.0085, 0.009).rotateZ(Math.PI / 2));

  // TUF Gaming LC 240: pump on the processor, radiator with two dark fans under the lid, hoses that dip to the card between them
  const pump = { y: 0.2675, z: -0.093 }, radiator = { x: -0.066, y: 0.3915, z: -0.069 };
  const block8 = (size: number, depth: number, material: Material, bevel: number) => plate(corners(-size, -size, size, size, size * 0.55), [], depth, material, bevel);
  add(
    at(block8(0.04, 0.02, plastic, 0.002), board - 0.006, pump.y, pump.z, 0, left), at(block8(0.036, 0.018, steelDark, 0.003), board - 0.026, pump.y, pump.z, 0, left),
    at(new Mesh(new CylinderGeometry(0.0265, 0.031, 0.004, 6), steelDark), board - 0.049, pump.y, pump.z, 0, 0, Math.PI / 2), at(rod(0.0235, 0.001, hole, 6), board - 0.0513, pump.y, pump.z, 0, 0, Math.PI / 2),
    ...tufMark().map((bar) => onCover(bar, pump.y + bar.position.y, pump.z + bar.position.x, 0.0505)),
    ...[-1, 1].map((end) => at(soft(0.12, 0.027, 0.017, steelDark, 0.003), radiator.x, radiator.y, radiator.z + end * 0.1275)),
    ...[-1, 1].map((side) => at(small(0.003, 0.027, 0.24, steelDark), radiator.x + side * 0.0585, radiator.y, radiator.z)),
    at(small(0.114, 0.018, 0.238, hole), radiator.x, radiator.y, radiator.z),
  );
  for (let i = 0; i < 22; i++) add(at(small(0.114, 0.0215, 0.0016, steelDark), radiator.x, radiator.y, radiator.z - 0.115 + i * 0.011));
  for (const end of [-1, 1]) {
    const z = radiator.z + end * 0.06, y = radiator.y - 0.0262;
    add(at(plate(corners(-0.0595, -0.0595, 0.0595, 0.0595, 0.004), [roundGap(0, 0, 0.056)], 0.0245, plastic), radiator.x, y - 0.0122, z, flat), at(rod(0.021, 0.02, steelDark, 20), radiator.x, y, z), at(new Mesh(new TorusGeometry(0.019, 0.0018, 6, 32), logo), radiator.x, y - 0.0101, z, flat));
    for (let i = 0; i < 7; i++) {
      const angle = (i * Math.PI * 2) / 7;
      add(at(small(0.036, 0.0012, 0.026, steelDark), radiator.x + Math.cos(angle) * 0.037, y, z - Math.sin(angle) * 0.037, 0.5, angle));
    }
  }
  for (const side of [-1, 1]) {
    const x = radiator.x + side * 0.018, bottom = 0.219 + side * 0.005;
    add(
      hose([[x, 0.374, 0.0595], [x, 0.33, 0.066], [x - 0.004, 0.258, 0.064], [x - 0.006, bottom + 0.012, 0.046], [x, bottom, 0.022], [x + 0.012, bottom + 0.014, -0.008], [-0.022 + side * 0.006, 0.247, -0.034], [-0.012, pump.y + side * 0.012, -0.06]], 0.0062, sleeve, 40, 9),
      at(rod(0.0078, 0.014, steelDark, 14), x, 0.374, 0.0592), at(rod(0.0078, 0.012, steelDark, 14), -0.012, pump.y + side * 0.012, -0.0605, 1.2),
    );
  }

  /* Graphics card, TUF Gaming RTX 3070 Ti: lies flat, its lettered edge faces the long glass */
  const card = { y: 0.125, back: -0.215, end: 0.085, left: -0.1, right: 0.027 };
  const lay = (outline: number[][], holes: Path[], y: number, height: number, material: Material, bevel: number) => at(plate(outline, holes, height, material, bevel), 0, y, 0, flat);
  const cut = (inset: number, slant = 0.018, back = card.back) => [
    [card.left + inset, -back], [card.left + inset, -card.end + inset + slant], [card.left + inset + slant, -card.end + inset],
    [card.right - inset - slant, -card.end + inset], [card.right - inset, -card.end + inset + slant], [card.right - inset, -back],
  ];
  const plateFace = cut(0.0045, 0.0165, card.back + 0.0035);
  const cardTop = card.y + 0.052, chip = { x: -0.037, z: -0.09 };
  add(
    lay(cut(0), [], card.y + 0.0015, 0.045, plastic, 0.003), lay(cut(0.004), [], card.y - 0.0005, 0.004, inner, 0.0008),
    // back plate: a pale rim around brushed black, with the open end where air passes through
    lay(cut(0.001), [new Path(plateFace.map(([x, y]) => new Vector2(x, y)))], cardTop - 0.0052, 0.0052, steel, 0.0005), lay(plateFace, [], cardTop - 0.005, 0.004, plastic, 0),
    at(small(0.072, 0.0006, 0.034, hole), -0.04, cardTop - 0.0007, 0.052),
    ...[...Array(9)].map((_, i) => at(small(0.072, 0.0012, 0.0011, steel), -0.04, cardTop - 0.0006, 0.037 + i * 0.0037)),
    at(small(0.018, 0.0016, 0.05, steelDark), -0.034, cardTop - 0.0004, 0.05, 0, 0.785),
    // cross brace behind the chip
    ...[-1, 1].map((side) => at(small(0.092, 0.0018, 0.0075, steel), chip.x, cardTop - 0.0003, chip.z, 0, side * 0.785)),
    at(small(0.036, 0.0024, 0.036, steel), chip.x, cardTop, chip.z), at(small(0.024, 0.0026, 0.024, hole), chip.x, cardTop + 0.0002, chip.z),
    at(word("GEFORCE RTX", 0.098, 0.0115), -0.0365, cardTop - 0.0007, -0.197, flat), at(word("TUF GAMING", 0.05, 0.0075), -0.056, cardTop - 0.0007, 0.0085, flat, 0, -2.356),
    // edge towards the glass: lettering, a thin line and the raised angular piece near the end
    at(word("GEFORCE RTX", 0.092, 0.0115), card.left - 0.0003, card.y + 0.03, -0.075, 0, left), // the diagonal light stripes below the lettering
    ...[...Array(24)].map((_, i) => at(plate([[0.0006, -0.0055], [0.0042, -0.0055], [-0.0006, 0.0055], [-0.0042, 0.0055]], [], 0.0008, light), card.left, card.y + 0.0105, -0.206 + i * 0.0078, 0, left)),
    at(plate([[-0.012, 0.008], [0.055, 0.008], [0.063, 0.018], [0.055, 0.042], [0, 0.042], [-0.02, 0.018]], [], 0.0022, steelDark, 0.0006), card.left + 0.0008, card.y, 0, 0, left),
  );
  for (const z of [-0.163, -0.067, 0.029]) {
    add(at(new Mesh(new TorusGeometry(0.0435, 0.0014, 4, 28), steel), -0.0365, card.y, z, Math.PI / 2), at(rod(0.0135, 0.003, steelDark, 18), -0.0365, card.y - 0.001, z));
    for (let i = 0; i < 11; i++) {
      const angle = (i * Math.PI * 2) / 11;
      add(at(small(0.0285, 0.0012, 0.012, plastic), -0.0365 + Math.cos(angle) * 0.0275, card.y - 0.0012, z - Math.sin(angle) * 0.0275, 0.3, angle, 0));
    }
  }
  const pet = at(join(bear()), -0.1185, FLOOR + 0.0262, 0.036, 0, 0.12);
  pet.name = "pet";
  // squeezed a little: only 4 cm are free between card and glass
  pet.scale.set(0.56, 0.94, 0.94);

  /* Sleeved cables */
  for (let i = 0; i < 12; i++) {
    const row = i % 2, step = (i - 5.5) * 0.0042;
    // wide ribbon from the board edge into the tray
    add(hose([[0.017 - row * 0.005, 0.25 + step, 0.024], [-0.011 - row * 0.006, 0.242 + step, 0.035], [-0.029 - row * 0.006 + step * 0.3, 0.215 + step * 0.8, 0.051], [-0.013 - row * 0.005, 0.192 + step * 0.6, 0.066], [0.015, 0.184 + step * 0.5, 0.069], [0.036, 0.18 + step * 0.5, 0.061]], 0.0019, sleeve, 16, 5));
    // supply of the graphics card, around its end and into the tray
    add(hose([[-0.082 + row * 0.005, cardTop - 0.004, 0.012 + i * 0.0026], [-0.086 + row * 0.006, cardTop + 0.02, 0.02 + i * 0.0026], [-0.076 + row * 0.004, cardTop + 0.022, 0.066 + i * 0.002], [-0.055, cardTop - 0.01, 0.094 + row * 0.003 + i * 0.0006], [-0.015, card.y + i * 0.001, 0.096 + row * 0.002], [0.036, card.y - 0.006 + step * 0.6, 0.084]], 0.0018, sleeve, 18, 5));
  }
  add(at(soft(0.013, 0.058, 0.008, plastic), 0.016, 0.25, 0.024), at(soft(0.016, 0.055, 0.004, plastic, 0.0015), -0.013, 0.242, 0.036, 0, 0.35));
  // loose cables lying across the bottom fans
  const over = FLOOR + 0.0285;
  for (let i = 0; i < 7; i++) add(hose([[0.032, over + 0.012 + i * 0.002, 0.035 - (i % 3) * 0.004], [-0.01, over + 0.01 - i * 0.001, 0.06 - i * 0.008], [-0.055 - i * 0.003, over + (i % 3) * 0.003, 0.066 - i * 0.004], [-0.088 - i * 0.002, over, 0.045 - i * 0.006], [-0.06, over + (i % 2) * 0.003, 0.012 - i * 0.004], [0.032, over + 0.009 + (i % 3) * 0.003, -0.012 - i * 0.002]], 0.0015, sleeve, 22, 5));

  /* Fans */
  const place = (part: Object3D, { x, y, z, turnX, turnY }: Spot) => at(part, x, y, z, turnX, turnY);
  for (const spot of FANS) add(place(new Group().add(...fanBody(plastic, light, haze)), spot));

  const pc = join(parts) as Item;
  const rotor = rotorShape();
  const rotors = FANS.map((spot) => place(new Mesh(rotor, spin), spot) as Mesh);
  pc.add(...rotors, pet); // apart from the joined parts, so he can dance
  // the cap of the power button, a part of its own so it can light up under the mouse
  pc.add((pc.userData.button = at(new Mesh(new CylinderGeometry(0.0036, 0.0036, 0.0012, 16), chrome), 0.0595, 0.362, FRONT - 0.002 + 0.0024, Math.PI / 2)));
  // draw the see-through parts from the inside out, the glass last
  for (const part of pc.children as Mesh[]) if (part.material === haze) part.renderOrder = -2; else if (part.material === spin || part.material === words) part.renderOrder = -1;

  let running = true;
  const rest = pet.position.y, still = prefersReducedMotion();
  let dancing = false, groove = 0, before = 0; // groove: 0 standing still, 1 in full swing
  pc.userData.dance = (on) => (dancing = on && !still);
  pc.userData.update = (seconds) => {
    if (running) rotors.forEach((one, i) => (one.rotation.z = seconds * (7 + i * 0.35)));
    groove = MathUtils.clamp(groove + (dancing ? 4 : -4) * Math.min(seconds - before, 0.1), 0, 1);
    before = seconds;
    const beat = ((seconds * 1000) / BEAT) * Math.PI;
    // a hop on every beat and a lean from side to side, along the glass: there is no room towards it
    pet.position.y = rest + groove * 0.006 * Math.abs(Math.sin(beat));
    pet.rotation.x = groove * 0.22 * Math.sin(beat);
  };
  pc.userData.power = (on) => {
    running = on;
    power.value = on ? 1 : 0;
    light.emissiveIntensity = on ? 1.05 : 0;
    spin.emissiveIntensity = on ? 1.25 : 0;
    logo.emissiveIntensity = memory.emissiveIntensity = on ? 1.05 : 0;
    haze.visible = on;
  };
  pc.userData.power(true);
  return pc;
}
