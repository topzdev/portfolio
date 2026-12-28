import { AdditiveBlending, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { FontLoader, type FontData } from "three/addons/loaders/FontLoader.js";
import { at, picture } from "./kit";
import letters from "./name-font.json"; // Figtree Black, only the letters of the name
import { addLedColor } from "./rgb";

const SIZE = 0.27; // font size: the capitals are 0.7 of this
const DEEP = 0.028;
const SOFT = 0.16; // how far the halo reaches

/** The name on the wall, in raised letters that glow in the dark. The origin is the middle of the foot of the first line. */
export function createSign() {
  const font = new FontLoader().parse(letters as unknown as FontData);
  const black = new MeshStandardMaterial({ color: "#050506", roughness: 0.5 });
  const halos: ShaderMaterial[] = [];

  const words = ["Christian", "Lugod"].map((word) => {
    const group = new Group();
    let x = 0;
    const spots: [string, number][] = [];
    for (const letter of word) {
      const { ha } = (letters.glyphs as Record<string, { ha: number }>)[letter];
      const wide = (ha / letters.resolution) * SIZE;
      const shape = new TextGeometry(letter, { font, size: SIZE, depth: DEEP, curveSegments: 10, bevelEnabled: true, bevelSize: 0.0022, bevelThickness: 0.004, bevelSegments: 3 });
      group.add(at(new Mesh(shape, black), x, 0, 0.018)); // a gap behind the letters lets their light out
      spots.push([letter, x]);
      x += wide - SIZE * 0.022;
    }
    // The light behind the letters is the same word, blurred.
    const [w, h] = [x + SOFT * 2, SIZE * 1.05 + SOFT * 2];
    const scale = 1024 / w;
    const blur: Texture = picture(1024, Math.round(h * scale), (pen) => {
      pen.fillStyle = "#000";
      pen.fillRect(0, 0, 1024, h * scale);
      const k = SIZE / letters.resolution;
      for (const [soft, strength] of [[0.045, 0.75], [0.012, 0.6]]) {
        pen.save();
        pen.filter = `blur(${soft * scale}px)`;
        pen.globalAlpha = strength;
        pen.globalCompositeOperation = "lighter";
        pen.fillStyle = "#fff";
        for (const [letter, left] of spots) {
          pen.save();
          pen.scale(scale, scale);
          pen.translate(SOFT + left, h - SOFT - SIZE * 0.25);
          pen.scale(k, -k);
          pen.fill(outline(letter), "nonzero");
          pen.restore();
        }
        pen.restore();
      }
    });
    const halo = new ShaderMaterial({
      uniforms: { glow: { value: blur }, power: { value: 1 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: "#include <common>\nvarying vec2 vAt; void main() { vAt = uv; vec3 transformed = position;\n#include <project_vertex>\n}",
      fragmentShader: `#include <common>
        uniform sampler2D glow; uniform float power; varying vec2 vAt;
        void main() {
          float light = texture2D(glow, vAt).r;
          gl_FragColor = vec4(mix(ledAt(vPlace), vec3(1., .82, .55), .35) * light * power, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    halo.onBeforeCompile = addLedColor;
    halos.push(halo);
    const plate = new Mesh(new PlaneGeometry(w, h), halo);
    group.add(at(plate, w / 2 - SOFT, h / 2 - SOFT - SIZE * 0.25, 0.001));
    group.userData.width = x;
    return group;
  });

  const sign = new Group().add(...words);
  return Object.assign(sign, {
    /** One line, or two on a tall screen. */
    stack: (two: boolean) => {
      // On a tall screen it is smaller and higher, next to the upright monitor and above his head.
      sign.scale.setScalar(two ? 0.74 : 1);
      sign.position.set(two ? -0.28 : 0.12, two ? 1.66 : 1.42, sign.position.z);
      const [first, last] = words.map((word) => word.userData.width as number);
      const space = SIZE * 0.24;
      words[0].position.set(two ? -first / 2 : -(first + space + last) / 2, 0, 0);
      words[1].position.set(two ? -last / 2 : words[0].position.x + first + space, two ? -SIZE * 0.86 : 0, 0);
    },
    night: (dark: boolean) => {
      for (const halo of halos) halo.uniforms.power.value = dark ? 1.1 : 0.7;
    },
  });
}

/** The outline of a letter as the font file has it. Curves come with their end first. */
function outline(letter: string) {
  const path = new Path2D();
  const steps = (letters.glyphs as Record<string, { o: string }>)[letter].o.split(" ");
  const next = () => Number(steps.shift());
  while (steps.length) {
    const kind = steps.shift();
    if (kind === "m") path.moveTo(next(), next());
    else if (kind === "l") path.lineTo(next(), next());
    else if (kind === "q") { const [x, y, a, b] = [next(), next(), next(), next()]; path.quadraticCurveTo(a, b, x, y); }
    else if (kind === "b") { const [x, y, a, b, c, d] = [next(), next(), next(), next(), next(), next()]; path.bezierCurveTo(a, b, c, d, x, y); }
  }
  return path;
}
