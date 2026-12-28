import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { prefersReducedMotion } from "@/lib/utils";
import { at, paint, picture, type Item } from "./kit";
import { sheet } from "./room";

const { clamp, degToRad, lerp, smoothstep } = MathUtils;

const HALF = 0.4, SLOT = 0.36; // half the width of the unit and of its outlet
const WHITE = "#efece2", CREAM = "#e9dfc6", SEAM = "#8d877a", DARK = "#17181a";
const SECONDS = 1.3, OPEN = degToRad(50), SWEEP = degToRad(5);

/** A point of the outline seen from the side: how far out, how high, and its colour. */
type Row = [z: number, y: number, color: string];
/** Two points in one place give a sharp edge. */
const paired = (rows: Row[]) => rows.flatMap((row): Row[] => [row, row]);

/** Pulls an outline along x. Each column says where it is and how far it is drawn in to `middle`: 1 closes the end. */
function pull(columns: [x: number, drawn: number][], rows: Row[], material: Material, middle = [0.1, 0.085]) {
  const part = sheet(columns.length - 1, rows.length - 1, material, (u, v) => {
    const [x, drawn] = columns[Math.round(u * (columns.length - 1))], [z, y] = rows[Math.round(v * (rows.length - 1))];
    return [x, lerp(y, middle[1], drawn), lerp(z, middle[0], drawn)];
  });
  const colors = rows.flatMap(([, , color]) => columns.flatMap(() => new Color(color).toArray()));
  part.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return part.geometry;
}

const cream = (rows: [number, number][]) => rows.map(([z, y]): Row => [z, y, CREAM]);
/** From the wall along the underside to the outlet, the round lower edge that the flap closes, and from there up the front to the wall. */
const UNDER = cream([[0, 0.012], [0.05, 0.003], [0.1, 0], [0.118, 0.001]]);
const LIP = cream([[0.118, 0.001], [0.135, 0.003], [0.153, 0.009], [0.171, 0.02], [0.185, 0.034], [0.195, 0.05], [0.2, 0.064]]);
const FRONT: Row[] = [
  ...cream([[0.2, 0.064], [0.203, 0.076], [0.204, 0.084]]),
  [0.204, 0.084, SEAM], [0.2, 0.085, SEAM], [0.2, 0.085, SEAM], [0.206, 0.087, SEAM],
  ...([[0.206, 0.087], [0.208, 0.1], [0.2095, 0.13], [0.21, 0.165], [0.2085, 0.205], [0.2045, 0.238], [0.197, 0.262], [0.186, 0.278], [0.171, 0.287], [0.152, 0.29]] as const).map(([z, y]): Row => [z, y, WHITE]),
];
const TOP: Row[] = [[0.152, 0.29, WHITE], [0, 0.29, WHITE]];
/** The slats of the air intake: dark gaps between white bars. */
const SLATS: Row[] = [[0.152, 0.29, WHITE], ...Array.from({ length: 9 }, (_, i) => 0.143 - i * 0.0135).flatMap((z): Row[] => [
  [z, 0.29, WHITE], ...paired([[z, 0.29, DARK], [z - 0.001, 0.284, DARK], [z - 0.007, 0.284, DARK], [z - 0.008, 0.29, DARK]]), [z - 0.008, 0.29, WHITE],
]), [0, 0.29, WHITE]];
const HOLLOW = paired([[0.118, 0.001, DARK], [0.1, 0.03, DARK], [0.105, 0.075, DARK], [0.16, 0.088, DARK], [0.2, 0.064, DARK]]);

function body(material: Material) {
  const whole = [...UNDER, ...LIP, ...FRONT, ...TOP, [0, 0.085, WHITE], [0, 0.085, CREAM], UNDER[0]] as Row[], inside = [0.15, 0.045];
  return new Mesh(mergeGeometries([
    pull([[-HALF, 1], [-HALF, 0.035], [-HALF, 0.035], [-HALF + 0.002, 0.01], [-HALF + 0.007, 0], [-SLOT, 0]], whole, material),
    pull([[-SLOT, 0], [SLOT, 0]], [...UNDER, ...HOLLOW, ...FRONT, ...SLATS], material),
    pull([[SLOT, 0], [HALF - 0.007, 0], [HALF - 0.002, 0.01], [HALF, 0.035], [HALF, 0.035], [HALF, 1]], whole, material),
    // The two ends of the outlet.
    ...[[[-SLOT, 0], [-SLOT, 1]], [[SLOT, 1], [SLOT, 0]]].map((ends) => pull(ends as [number, number][], [...LIP, ...[...HOLLOW].reverse()].map(([z, y]): Row => [z, y, DARK]), material, inside)),
  ]), material);
}

/** The flap has its hinge at the origin, under its rear edge, and lies in the lower edge of the unit when it is shut. */
function flap(material: Material) {
  const [z0, y0] = [0.121, 0.004], wide = SLOT - 0.003;
  const outer = LIP.map(([z, y]): Row => [lerp(z, z0, 0.03) - z0, y - y0 + 0.001, CREAM]);
  const inner = [...outer].reverse().map(([z, y]): Row => [z * 0.975 - 0.002, y + 0.0035, "#d8cfb9"]);
  const rows = [...outer, outer[outer.length - 1], ...inner.slice(0, 1), ...inner, inner[inner.length - 1], outer[0]];
  const middle = [0.045, 0.022];
  const hinge = new Group().add(new Mesh(mergeGeometries([
    pull([[-wide, 0], [wide, 0]], rows, material), pull([[-wide, 1], [-wide, 0]], rows, material, middle), pull([[wide, 0], [wide, 1]], rows, material, middle),
  ]), material));
  return at(hinge, 0, y0, z0);
}

/** A green lamp and the temperature, in seven bars per digit. */
function display() {
  const map = picture(192, 64, (pen) => {
    pen.fillStyle = pen.shadowColor = "#25e065";
    pen.shadowBlur = 14;
    pen.beginPath();
    pen.arc(34, 34, 6, 0, 7);
    pen.fill();
    pen.strokeStyle = pen.shadowColor = "#2fd3a2";
    pen.lineWidth = 5;
    pen.lineCap = "round";
    const bars = { a: [2, 0, 18, 0], b: [20, 2, 20, 16], c: [20, 20, 20, 34], d: [2, 36, 18, 36], e: [0, 20, 0, 34], f: [0, 2, 0, 16], g: [2, 18, 18, 18] };
    [[92, "abged"], [130, "fgbc"]].forEach(([left, lit]) => [...(lit as string)].forEach((name) => {
      const [x1, y1, x2, y2] = bars[name as keyof typeof bars];
      pen.beginPath();
      pen.moveTo(+left + x1, 14 + y1);
      pen.lineTo(+left + x2, 14 + y2);
      pen.stroke();
    }));
  });
  return at(new Mesh(new PlaneGeometry(0.084, 0.028), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })), 0.285, 0.118, 0.2105, -0.04);
}

/** Faint streaks of cool air that leave the outlet and sink. `flow` moves them, `strength` fades them. */
function breeze() {
  const air = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { flow: { value: 0 }, strength: { value: 0 } },
    vertexShader: `attribute float phase; varying vec2 vAt; varying float vPhase;
void main() { vAt = uv; vPhase = phase; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float flow; uniform float strength; varying vec2 vAt; varying float vPhase;
void main() {
  float side = sin(vAt.x * 3.1416), wave = 0.5 + 0.5 * sin((vAt.y * 1.1 - flow * 0.32 + vPhase) * 6.2832);
  float shown = side * side * smoothstep(0.0, 0.12, vAt.y) * (1.0 - smoothstep(0.35, 1.0, vAt.y)) * (0.15 + 0.85 * wave * wave);
  gl_FragColor = vec4(0.86, 0.95, 1.0, shown * strength);
  #include <colorspace_fragment>
}`,
  });
  const ribbons = [[-0.27, 0.07, 0.62, 0.1], [-0.12, 0.05, 0.78, 0.55], [0.03, 0.08, 0.7, 0.3], [0.17, 0.05, 0.85, 0.8], [0.29, 0.06, 0.6, 0.45]].map(([x, wide, drop, phase]) => {
    const ribbon = sheet(2, 22, air, (u, v) => [
      x * (1 + v * 0.18) + (u - 0.5) * wide * (0.6 + v) + Math.sin(v * 5 + phase * 9) * 0.018, 0.005 - drop * (0.12 * v + 0.88 * v ** 1.7), 0.2 + 0.4 * (1 - (1 - v) ** 1.8),
    ]).geometry;
    return ribbon.setAttribute("phase", new Float32BufferAttribute(new Array(ribbon.attributes.position.count).fill(phase), 1)) as BufferGeometry;
  });
  return { mesh: new Mesh(mergeGeometries(ribbons), air), flow: air.uniforms.flow, strength: air.uniforms.strength };
}

/** A split type air conditioner. Its back is on z=0 and its lowest edge on y=0. */
export function createAircon(): Item {
  const plastic = paint("#ffffff", 0.42, 0, { vertexColors: true });
  const lid = flap(plastic), digits = display(), { mesh: streaks, flow, strength } = breeze();
  const unit: Item = new Group().add(body(plastic), lid, digits, streaks);

  let on = false, still = false, last = 0, way = 0, swing = 0;
  const pose = () => {
    const open = smoothstep(way, 0, 1);
    lid.rotation.x = open * (OPEN + Math.sin(swing * 0.7) * SWEEP);
    strength.value = still ? 0 : open * 0.42;
    streaks.visible = strength.value > 0;
  };
  unit.userData = {
    power: (next: boolean) => {
      on = digits.visible = next;
      still = prefersReducedMotion();
      if (still) [way, swing] = [on ? 1 : 0, 0];
      pose();
    },
    update: (seconds: number) => {
      const step = clamp(seconds - last, 0, 0.1);
      last = seconds;
      if (still || (!on && way === 0)) return;
      way = clamp(way + (on ? step : -step) / SECONDS, 0, 1);
      swing = way === 0 ? 0 : swing + step; // it always starts to sweep from the middle
      flow.value += step;
      pose();
    },
  };
  unit.userData.power!(false);
  return unit;
}
