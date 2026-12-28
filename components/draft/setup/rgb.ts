import {
  AdditiveBlending, BoxGeometry, Color, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3, type Material, type Object3D,
} from "three";
import { at, join, paint } from "./kit";

/* The coloured lights: a Govee RGBIC strip along the arm of the ultrawide and behind it, the PC and the keyboard.
   Their colour only depends on the place in the room and the time, so all of them stay in step. */

const uniforms = { ledFlow: { value: 1 }, ledColor: { value: new Color() }, ledTime: { value: 0 }, ledRoom: { value: 1 }, ledRise: { value: 0 } };

const COLOR_AT = `
  uniform float ledFlow; uniform vec3 ledColor; uniform float ledTime; varying vec3 vPlace;
  vec3 ledAt(vec3 place) {
    float hue = fract(place.x * 0.42 + place.y * 0.3 - ledTime);
    vec3 rainbow = clamp(abs(mod(hue * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
    return mix(ledColor, rainbow, ledFlow);
  }`;

/** One colour for all lights, or `null` for the flowing rainbow. */
export function setLight(color: string | null) {
  uniforms.ledFlow.value = color ? 0 : 1;
  if (color) uniforms.ledColor.value.set(color);
}

/** Lets the colours flow, and gives `lamp` the colour of the lights at its place. */
export function flowLight(seconds: number, lamp: { color: Color; position: Vector3 }) {
  uniforms.ledTime.value = (seconds * 0.07) % 1;
  if (!uniforms.ledFlow.value) lamp.color.copy(uniforms.ledColor.value);
  else {
    const hue = lamp.position.x * 0.42 + lamp.position.y * 0.3 - uniforms.ledTime.value + 1;
    const part = (shift: number) => Math.min(1, Math.max(0, Math.abs(((hue * 6 + shift) % 6) - 3) - 1));
    lamp.color.setRGB(part(0), part(4), part(2));
  }
  lamp.color.lerp(WARM, 0.07); // a pure colour would leave everything else in the room black
}
const WARM = new Color("#ffb978");

/** How strongly the strip colours the wall: 1 in the dark. */
export const setGlow = (strength: number) => { uniforms.ledRoom.value = strength; };
/** How much higher than usual the desk is, for the glow on the wall. */
export const setRise = (rise: number) => { uniforms.ledRise.value = rise; };

type Shader = { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string };

/** Gives a shader the function `ledAt(vPlace)`. */
export function addLedColor(shader: Shader) {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vPlace;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.)).xyz;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${COLOR_AT}`);
}

/** Makes what a material gives off take the colour of the lights. */
export function lit<T extends Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    addLedColor(shader);
    shader.fragmentShader = shader.fragmentShader.includes("#include <emissivemap_fragment>")
      ? shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= ledAt(vPlace);")
      : shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= ledAt(vPlace) + 0.12;");
  };
  return material;
}

export type Stretch = [from: Vector3, to: Vector3, out: Vector3];

/** Tape with 60 lights a metre. Every stretch runs straight from one place to another and shines to `out`. */
export function strip(stretches: Stretch[]): Object3D[] {
  const tape = lit(paint("#b9aca4", 0.5, 0, { emissive: "#ffffff", emissiveIntensity: 0.55 }));
  const led = lit(new MeshBasicMaterial({ color: new Color(2.4, 2.4, 2.4) }));
  let next = 0.5 / 60; // from the start of a stretch to its first light
  return stretches.flatMap(([from, to, out]) => {
    const long = from.distanceTo(to), along = to.clone().sub(from).normalize();
    const turn = new Matrix4().makeBasis(along, out.clone().cross(along), out);
    const put = (part: Mesh, far: number) => {
      part.setRotationFromMatrix(turn);
      part.position.copy(from).addScaledVector(along, far);
      return part;
    };
    const parts = [put(new Mesh(new BoxGeometry(long + 0.0004, 0.01, 0.001), tape), long / 2)];
    for (; next < long; next += 1 / 60) parts.push(put(new Mesh(new BoxGeometry(0.005, 0.005, 0.0024), led), next));
    next -= long;
    return parts;
  });
}

/** The strip on the arm of the ultrawide, and its light on the wall. The ultrawide itself brings the part behind the screen. */
export function createStrip(wide: Object3D, desk: number, wall: number) {
  const tape: Stretch[] = wide.userData.tape, place = wide.position.toArray(), hidden = new MeshBasicMaterial();
  // The tape is only 1 cm wide, so the pointer meets this around it.
  const grip = at(join(tape.map(([from, to, out]) => {
    const along = to.clone().sub(from), part = new Mesh(new BoxGeometry(along.length() + 0.008, 0.026, 0.01), hidden);
    part.setRotationFromMatrix(new Matrix4().makeBasis(along.normalize(), out.clone().cross(along), out));
    part.position.copy(from).lerp(to, 0.5);
    return part;
  })), ...place);
  grip.visible = false;
  const tapes = new Group().add(at(join(strip(tape)), ...place), grip);
  tapes.userData.grip = grip;
  const glow = new Mesh(new PlaneGeometry(3.4, 2.3), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "varying vec3 vPlace; void main() { vPlace = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.); }",
    fragmentShader: `uniform float ledRoom, ledRise; ${COLOR_AT}
      void main() {
        vec2 spot = vPlace.xy - vec2(0., ledRise);
        float arm = length(max(abs(spot - vec2(-0.23, ${(desk + 0.18).toFixed(3)})) - vec2(0.15, 0.17), 0.));
        float screen = length(max(abs(spot - vec2(0., ${(desk + 0.334).toFixed(3)})) - vec2(0.38, 0.15), 0.));
        float light = 0.45 * exp(-arm * 5.) + 0.42 * exp(-screen * 5.);
        light *= smoothstep(1.7, 1.2, abs(spot.x)) * smoothstep(2.3, 1.9, spot.y);
        gl_FragColor = vec4(ledAt(vPlace) * light * ledRoom, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  return tapes.add(at(glow, 0, 1.15, wall + 0.004));
}
