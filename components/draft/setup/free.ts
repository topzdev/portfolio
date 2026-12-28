import { Box3, PerspectiveCamera, Ray, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/* Looking around freely, in the full screen. This file is only downloaded when a visitor opens that. */

/** Where the visitor's camera may be: inside the room, and never past the curtains. */
export const CAMERA_BOX = new Box3(new Vector3(-0.95, 0.15, -0.35), new Vector3(1.5, 2.28, 4.6));
/** Where the point it turns about may be. This lies inside the other box. */
export const TARGET_BOX = new Box3(new Vector3(-0.9, 0.2, -0.3), new Vector3(1.4, 1.95, 3.4));
const CLOSEST = 0.2;

const shift = new Vector3(), way = new Vector3();
/** Brings a camera from behind a wall forward along its own line, and says what share of its distance is left. */
export function pull(eye: Vector3, target: Vector3) {
  way.copy(eye).sub(target);
  let share = 1;
  for (const axis of ["x", "y", "z"] as const) {
    const edge = way[axis] < 0 ? CAMERA_BOX.min[axis] : CAMERA_BOX.max[axis];
    if (way[axis]) share = Math.min(share, (edge - target[axis]) / way[axis]);
  }
  eye.copy(target).addScaledVector(way, share);
  return share;
}

/** Keeps the camera in the room. At a wall the point it turns about gives way, so going round the desk ends with a look over the desk into my bedroom. Only where that has no room either does the camera come closer. */
export function keep(eye: Vector3, target: Vector3) {
  for (const [point, { min, max }] of [[target, TARGET_BOX], [eye, CAMERA_BOX], [target, TARGET_BOX]] as const) {
    shift.copy(point).clamp(min, max).sub(point);
    eye.add(shift);
    target.add(shift);
  }
  target.clamp(TARGET_BOX.min, TARGET_BOX.max); // adding rounds
  pull(eye, target);
}

/** The point to turn about: what the camera looks at, or the last point before it on the same line that is inside the box. */
export function pivot(eye: Vector3, to: Vector3, target: Vector3) {
  target.copy(to);
  if (TARGET_BOX.containsPoint(to)) return target;
  const ray = new Ray(eye, to.clone().sub(eye).normalize());
  return ray.intersectBox(TARGET_BOX, target) ?? target;
}

type Options = {
  /** The visitor takes the camera. */
  onStart: () => void;
  /** The arrow keys belong to a game now. */
  busy: () => boolean;
  /** Glides to a stop. */
  smooth: boolean;
};

export type Free = ReturnType<typeof createFree>;

/** `solid` are the things the camera can't go into. */
export function createFree(canvas: HTMLCanvasElement, solid: Box3[], { onStart, busy, smooth }: Options) {
  const eye = new PerspectiveCamera(); // not the camera of the scene: that one also shifts its picture and flies by itself
  const controls = new OrbitControls(eye, canvas);
  Object.assign(controls, { enableDamping: smooth, dampingFactor: 0.12, rotateSpeed: 0.6, minDistance: CLOSEST, minPolarAngle: 0.3, maxPolarAngle: Math.PI / 2 });
  controls.addEventListener("start", onStart);
  const last = { eye: new Vector3(), target: new Vector3() };
  const inside = (point: Vector3) => solid.some((box) => box.distanceToPoint(point) < 0.07);

  const stop = new AbortController();
  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !controls.enabled || busy()) return;
    const target = event.target as HTMLElement;
    if (target !== document.body && !target.closest("[data-steers]")) return; // a card, a list and a text box use these keys themselves
    const [x, y] = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key] ?? [0, 0];
    const zoom = { "+": 1, "=": 1, "-": -1, _: -1 }[event.key];
    if (!x && !y && !zoom) return;
    event.preventDefault();
    onStart();
    if (zoom) controls[zoom > 0 ? "dollyIn" : "dollyOut"](0.88);
    else if (event.shiftKey) controls.pan(x * 60, y * 60);
    else {
      controls.rotateLeft(x * 0.16);
      controls.rotateUp(y * 0.1);
    }
  }, { signal: stop.signal });

  return {
    controls,
    /** Stands the camera of a view inside the room, with a wider lens to make up for it. */
    fit: (aim: { from: Vector3; to: Vector3; fov: number }) => {
      const share = pull(aim.from, aim.to);
      if (share < 1) aim.fov = Math.max(aim.fov, Math.min(75, (Math.atan(Math.tan((aim.fov * Math.PI) / 360) / share) * 360) / Math.PI));
    },
    /** Takes over from a camera that stands at `from` and looks at `to`. */
    take: (from: Vector3, to: Vector3, fov: number) => {
      eye.position.copy(from);
      eye.fov = fov; // sliding needs it, to stay under the finger
      pivot(from, to, controls.target);
      last.eye.copy(from);
      last.target.copy(controls.target);
    },
    /** Moves on by one picture and puts the camera in `from` and `to`. */
    move: (from: Vector3, to: Vector3) => {
      const { position } = eye, { target } = controls;
      controls.update();
      keep(position, target);
      if (inside(position) && !inside(last.eye)) {
        const ahead = target.clone().sub(position);
        if (ahead.angleTo(shift.copy(last.target).sub(last.eye)) < 1e-4) {
          position.copy(last.eye);
          target.copy(last.target);
        } else {
          // It stops at a thing but still turns, on the spot. Between the wall and the monitors there is no room for that: there it goes through.
          pivot(last.eye, ahead.add(last.eye), ahead);
          if (ahead.distanceTo(last.eye) > CLOSEST && TARGET_BOX.distanceToPoint(ahead) < 1e-3) {
            position.copy(last.eye);
            target.copy(ahead);
          }
        }
      }
      eye.lookAt(target);
      eye.updateMatrixWorld();
      from.copy(last.eye.copy(position));
      to.copy(last.target.copy(target));
    },
    dispose: () => {
      stop.abort();
      controls.dispose();
    },
  };
}
