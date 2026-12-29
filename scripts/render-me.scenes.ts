// How he moves in the scenes of components/fx/scenes.ts, for scripts/render-me.page.ts.
import { BoxGeometry, CylinderGeometry, DirectionalLight, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SkinnedMesh, Vector3, type Object3D } from "three";
import { FIST, pose, type Pose } from "../components/draft/buildMe";
import type { Portrait } from "../components/draft/createPortrait";
import { FRAME, GAZE, LIFT, SCENES, type Scene } from "../components/fx/scenes";
import { createArmor } from "./render-me.armor";
import { createSuit } from "./render-me.suit";

type Spot = [x: number, y: number, z: number];
type Name = keyof typeof SCENES;
const DEG = Math.PI / 180;
const RISE = 0.423; // his hips above the seat, when he stands
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

type Drawn = {
  edge: number;
  door?: number;
  legs?: () => void;
  shut?: boolean;
  /** For something that starts from rest: `begin` starts it, and this is how many pictures later it is. */
  frames?: number;
  begin?: () => void;
};

/** Next to his leg, as he stands. */
const HANGING = pose([0.27, 0.477, 0.03], [0.04, -1, 0.12], [-1, 0, 0], [0.3, 0, -1], 14, 6);
/** One finger straight, or two, and the others in a fist. */
const ONE = [0, 3, 6, ...FIST.slice(3)];
const TWO = [0, 3, 6, 0, 3, 6, ...FIST.slice(6)];
/** A leg: where its ankle is, where its knee points, how far the foot is turned out, and how much it hangs from the ankle instead of standing on the floor. */
type Leg = { ankle: Spot; knee: Spot; out: number; hangs: number };
const FLAT = [0, 5, 8, -2, 4, 7, 0, 5, 8, 3, 8, 12, -8, -5, 0, 20];

/** What puts his arms where a scene wants them. Also for the video of scripts/render-covers.page.ts. */
export function createArms(me: Object3D) {
  const where = (bone: string) => me.getObjectByName(bone)!.getWorldPosition(new Vector3());
  /** One arm with its wrist at `at` in the room, whatever way he is turned himself. `side` is 1 for the visitor's right. */
  const arm = (side: 1 | -1, at: Spot, fingers: Spot, palm: Spot, elbow: Spot, curl: number | number[], drop = 0, standing = true): Pose => {
    me.updateMatrixWorld(true);
    const back = me.quaternion.clone().invert();
    const local = (way: Spot): Spot => { const v = new Vector3(...way).applyQuaternion(back); return [v.x * side, v.y, v.z]; };
    const spot = me.worldToLocal(new Vector3(...at));
    return pose([spot.x * side, spot.y - (standing ? RISE : 0), spot.z], local(fingers), local(palm), local(elbow), curl, drop);
  };
  /** His right arm in a wave: the elbow stays where `upper` points from his shoulder, and only his forearm swings, `tilt` radians to the visitor's right of upright.
   * `lifted` is how far it has come up from his side: it comes up in front of him, so it never sticks out of the picture. */
  const waving = (upper: Spot, tilt: number, lifted = 1, standing = true): Pose => {
    me.updateMatrixWorld(true);
    const [shoulder, elbow, wrist] = ["upperArmR", "foreArmR", "handR"].map(where);
    const turn = (1 - lifted) * Math.PI;
    const out = new Vector3(-0.12, -1, 0).lerp(new Vector3(...upper).normalize(), lifted).normalize();
    const way = new Vector3(Math.sin(tilt), Math.cos(tilt) * Math.cos(turn), Math.sin(turn)).normalize();
    const at = shoulder.clone().addScaledVector(out, shoulder.distanceTo(elbow)).addScaledVector(way, elbow.distanceTo(wrist));
    return arm(-1, at.toArray(), way.toArray(), [0, -Math.sin(turn), Math.cos(turn)], out.toArray(), FLAT, 6, standing);
  };
  return { where, arm, waving };
}

export function createScenes({ stage, look }: Portrait) {
  const { renderer, scene, camera, rig, swing } = stage;
  const { me } = rig;
  const { where, arm, waving } = createArms(me);
  // What he is behind: it hides him, and is not in the picture itself.
  const ledge = new Mesh(new BoxGeometry(6, 6, 1), new MeshBasicMaterial({ colorWrite: false }));
  ledge.renderOrder = -1;
  scene.add(ledge);

  // How his feet are when he stands.
  rig.stand(1);
  rig.update(0, true);
  const ANKLE = me.getObjectByName("footL")!.getWorldPosition(new Vector3()).y;
  const SOLES = { L: me.getObjectByName("footL")!.getWorldQuaternion(new Quaternion()), R: me.getObjectByName("footR")!.getWorldQuaternion(new Quaternion()) };

  const FEET = { L: where("footL").toArray(), R: where("footR").toArray() };
  /** The turn that has -y along a bone and +z on the side its knee points to. */
  const along = (way: Vector3, knee: Vector3) => {
    const y = way.clone().normalize().negate();
    const x = y.clone().cross(knee).normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
  };
  const straight = (bone: string, next: string) => along(where(next).sub(where(bone)), new Vector3(0, 0, 1)).invert().multiply(me.getObjectByName(bone)!.getWorldQuaternion(new Quaternion()));
  const LEGS = { L: [straight("thighL", "shinL"), straight("shinL", "footL")], R: [straight("thighR", "shinR"), straight("shinR", "footR")] };

  /** Fingers over an edge: they go on and then bend down round it. */
  const GRIP = [30, 70, 95, 28, 70, 95, 28, 70, 95, 30, 70, 95, 5, 15, 25, 10];

  /** Turns a bone so that the way from it to `next` goes `share` of the way to `target`. */
  const aim = (bone: string, next: string, target: Spot, share: number) => {
    const from = where(next).sub(where(bone)).normalize();
    const to = from.clone().lerp(new Vector3(...target).normalize(), share).normalize();
    const one = me.getObjectByName(bone)!;
    const parent = one.parent!.getWorldQuaternion(new Quaternion());
    one.quaternion.premultiply(parent.clone().invert().multiply(new Quaternion().setFromUnitVectors(from, to)).multiply(parent));
  };
  /** Bends his legs so that his feet are flat on the floor, `apart` metres from the middle and turned out a bit, with his knees going out by `out` for every metre forward. */
  const plant = (apart: number, out: number) => {
    for (const [end, side] of [["L", 1], ["R", -1]] as const) {
      const [hip, knee, ankle] = [`thigh${end}`, `shin${end}`, `foot${end}`].map(where);
      const [thigh, shin] = [hip.distanceTo(knee), knee.distanceTo(ankle)];
      const way = new Vector3(side * apart, ANKLE, -0.24).sub(hip);
      const far = Math.min(way.length(), thigh + shin - 0.001);
      way.normalize();
      const forward = new Vector3(side * out, 0, 1);
      forward.addScaledVector(way, -forward.dot(way)).normalize();
      const along = (thigh ** 2 - shin ** 2 + far ** 2) / (2 * far);
      const bent = way.clone().multiplyScalar(along).addScaledVector(forward, Math.sqrt(thigh ** 2 - along ** 2));
      aim(`thigh${end}`, `shin${end}`, bent.toArray(), 1);
      aim(`shin${end}`, `foot${end}`, way.multiplyScalar(far).sub(bent).toArray(), 1);
      const foot = me.getObjectByName(`foot${end}`)!;
      foot.quaternion.copy(foot.parent!.getWorldQuaternion(new Quaternion()).invert()).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), side * 0.3)).multiply(SOLES[end]);
    }
  };
  /** Puts a leg where it should be, and turns it so that its knee bends the way it points. */
  const step = (end: "L" | "R", { ankle, knee: points, out, hangs }: Leg) => {
    const [hip, knee, foot] = [`thigh${end}`, `shin${end}`, `foot${end}`].map(where);
    const [thigh, shin] = [hip.distanceTo(knee), knee.distanceTo(foot)];
    const way = new Vector3(...ankle).sub(hip);
    const far = Math.min(way.length(), thigh + shin - 0.001);
    way.normalize();
    const forward = new Vector3(...points);
    forward.addScaledVector(way, -forward.dot(way)).normalize();
    const share = (thigh ** 2 - shin ** 2 + far ** 2) / (2 * far);
    const bent = way.clone().multiplyScalar(share).addScaledVector(forward, Math.sqrt(thigh ** 2 - share ** 2));
    const turns = [along(bent, forward), along(way.multiplyScalar(far).sub(bent), forward)];
    const put = (bone: string, turn: Quaternion) => {
      const one = me.getObjectByName(bone)!;
      one.quaternion.copy(one.parent!.getWorldQuaternion(new Quaternion()).invert()).multiply(turn);
    };
    put(`thigh${end}`, turns[0].clone().multiply(LEGS[end][0]));
    put(`shin${end}`, turns[1].clone().multiply(LEGS[end][1]));
    const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), out * (end === "L" ? 1 : -1));
    const hanging = turns[1].multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.5));
    put(`foot${end}`, flat.slerp(hanging, hangs).multiply(SOLES[end]));
  };
  /** He stands behind the bottom of the screen. `firm` keeps his arms from coming through his shirt where they hang next to it, but hides a hand in front of it. */
  const inCorner = (firm: boolean) => {
    me.traverse((part) => {
      if (part instanceof Mesh && part.material.name === "cloth_black") Object.assign(part.material, { polygonOffset: firm, polygonOffsetUnits: -6000 });
    });
    me.position.set(0.04, 0, 0);
    me.rotation.set(0, -0.12, 0);
    return 1.08;
  };
  /** The poses of `teleport`: how his body moves and turns from standing, his arms (the visitor's left first), his legs, and if his brows frown. */
  const POSES: { root: Spot; turn: Spot; right: Pose; left: Pose; legR: Leg; legL: Leg; frown: boolean }[] = [
    {
      root: [0, 0, 0], turn: [0, 0, 0],
      right: pose([0.0, 1.07, 0.25], [0, 1, -0.05], [-1, 0, 0.1], [1, -0.55, 0.1], ONE, 0),
      left: pose([0.115, 1.03, 0.31], [-1, 0.25, 0.1], [0, 0, -1], [1, -0.35, 0.1], [40, 85, 125, 40, 85, 125, 40, 85, 125, 40, 85, 125, 0, -15, -20, 0], 0),
      legR: { ankle: [0.03, 0.5, 0.12], knee: [-1, 0.1, 0.45], out: 0, hangs: 1 },
      legL: { ankle: [0.05, FEET.L[1], FEET.L[2]], knee: [0, 0, 1], out: 0.15, hangs: 0 },
      frown: false,
    },
    {
      root: [0.09, -0.45, -0.1], turn: [0.1, 0, 0.05],
      right: pose([0.0, 1.07, 0.23], [0, 1, -0.05], [-1, 0, 0.1], [0.9, -0.8, 0.2], ONE, 0),
      left: pose([0.68, 0.93, 0.08], [1, -0.05, 0.05], [0, -1, 0], [0, -0.3, -1], ONE, 0),
      legR: { ankle: [-0.2, FEET.R[1], 0], knee: [-0.8, 0, 0.8], out: 0.7, hangs: 0 },
      legL: { ankle: [0.88, FEET.L[1], -0.08], knee: [0.2, 0.3, 1], out: 0.5, hangs: 0 },
      frown: false,
    },
    {
      root: [0, 0, 0], turn: [0, 0, 0],
      right: pose([0.185, 1.23, 0.245], [-0.58, 0.88, -0.2], [-0.65, -0.4, -0.75], [0.8, -1, 0.3], TWO, 0),
      left: HANGING,
      legR: { ankle: [FEET.R[0] - 0.04, FEET.R[1], FEET.R[2]], knee: [0, 0, 1], out: 0.2, hangs: 0 },
      legL: { ankle: [FEET.L[0] + 0.04, FEET.L[1], FEET.L[2]], knee: [0, 0, 1], out: 0.2, hangs: 0 },
      frown: true,
    },
  ];
  /** An arm that has gone `share` of the way from his side to a pose. */
  const toward = (to: Pose, share: number): Pose => ({
    at: HANGING.at.clone().lerp(to.at, share).add(new Vector3(0.05, 0, 0.12).multiplyScalar(Math.sin(share * Math.PI))), // round his chest, not through it
    turn: HANGING.turn.clone().slerp(to.turn, share),
    elbow: HANGING.elbow.clone().lerp(to.elbow, share),
    bends: HANGING.bends.map((bend, k) => mix(bend, to.bends[k], share)),
    drop: mix(HANGING.drop, to.drop, share),
  });
  const [suit, armor] = [createSuit(me), createArmor(me)];
  // What he slides down on. The rest of it, over the picture, is in ChatGuy.module.css, in the same colour.
  const rope = new Mesh(new CylinderGeometry(0.02, 0.02, 6, 12), new MeshBasicMaterial({ color: "#b08a57", toneMapped: false }));
  rope.position.set(0.25, 0, 0.26);
  scene.add(rope);
  /** What he does in `antics`, nine pictures each and ten for the yawn: the number of a flex in buildMe.ts, or null for the yawn. */
  const FORMS = [0, 2, null];

  /** Each one gets the number of the picture, and returns where the edge is, and the `door` that hides him when that is not at the edge. `come` is how far he is in, `beat` goes round once while he does his thing and `busy` is 1 then. */
  const act: Record<Name, (i: number, come: number, beat: number, busy: number) => Drawn> = {
    // Leans in from the right and waves. Nothing is under him here, so he leans nearly flat: all of him that is cut off is cut off by the side of the screen.
    projects: (i, come, beat, busy) => {
      me.position.set(mix(2.5, 1.66, come), 0.8, 0);
      me.rotation.set(0, -0.2, mix(1.05, 1.3, come));
      const wave = Math.sin(beat) * busy;
      const x = me.position.x - 1.66;
      const up = smooth(come * 2 - 1);
      rig.strike([
        arm(-1, [x - 0.4 + wave * 0.03, mix(1.0, 1.1, up), 0.3], [-0.1 + wave * 0.4, 1, 0], [0, 0, 1], [-0.4, -1, 0], FLAT),
        arm(1, [x + 0.95, 1.25, 0.05], [1, -0.2, 0], [0, -1, 0], [0, 1, -1], 14),
      ]);
      look(-0.35, 0);
      return { edge: 1.68 };
    },
    // Hangs over the edge upside down, holding it with both hands, and sways.
    skills: (i, come, beat, busy) => {
      const edge = 1.95;
      const sway = Math.sin(beat) * busy;
      me.rotation.set(0, 0, Math.PI + sway * 0.08);
      me.position.set(sway * 0.03, edge + mix(2.1, 1.1, come), -0.17);
      const hand = (side: 1 | -1) => arm(side, [-side * 0.36, edge - 0.02, 0.12], [side * 0.1, 1, 0.05], [0, 0, -1], [-side, -0.2, -0.3], [8, 12, 16, 6, 12, 16, 8, 12, 16, 12, 16, 20, 0, 5, 10, 0]);
      rig.strike([hand(-1), hand(1)]);
      look(-sway * 0.6, 0);
      return { edge };
    },
    // Climbs on the edge and sits there with his headphones on, nodding and swinging his legs.
    music: (i, come, beat, busy) => {
      rig.stand(0);
      rig.wear("headset");
      const edge = 0.44;
      const scoot = smooth(come * 3 - 2);
      me.rotation.set(0, 0, Math.sin(beat) * busy * 0.03);
      me.position.set(0, mix(-1.75, 0, smooth(come * 1.5)), mix(-0.95, 0, scoot));
      const hand = (side: 1 | -1) => arm(side, [side * 0.33, edge + 0.045, 0.27], [side * 0.1, -0.05, 1], [0, -1, 0], [side, 0, -0.6], GRIP, 4, false);
      rig.strike([hand(-1), hand(1)]);
      look(0, busy * (0.35 + Math.cos(beat * 2) * 0.55));
      return {
        edge,
        legs: () => { for (const [end, side] of [["L", 1], ["R", -1]] as const) swing(`shin${end}`, 0.12 + Math.sin(beat) * side * busy * 0.38); },
      };
    },
    // Pulls himself up: first his fingers, then his eyes, then he leans on the edge and looks round.
    testimonials: (i, come, beat, busy) => {
      const edge = 1.14;
      me.rotation.set(0.1 * come, 0, Math.sin(beat) * busy * 0.07);
      me.position.set(Math.sin(beat) * busy * 0.05, mix(-1, 0, come), -0.32);
      const hand = (side: 1 | -1) => arm(side, [side * 0.3, edge + 0.04, -0.02], [-side * 0.15, 0.05, 1], [0, -1, 0], [side, 0.1, -0.3], GRIP, -4);
      rig.strike([hand(-1), hand(1)]);
      look(Math.sin(beat) * busy * 0.9, 0);
      return { edge };
    },
    // Lets himself down from the line, dangles from it and pulls himself up on it.
    contact: (i, come, beat, dangling) => {
      const edge = 2.12;
      const pull = smooth((i - 13) / 10); // 1 is with his chin over the line
      const busy = pull ? 0 : dangling;
      if (pull > 0.1) rig.act("sulk"); // his brows show the effort
      const sway = Math.sin(beat) * busy;
      const tilt = sway * 0.13;
      const under = mix(-0.95, -0.08, come) - pull * 0.53; // how far he hangs down: lower, and his arms are too short for the line
      me.rotation.set(0, 0, tilt);
      me.position.set(Math.sin(tilt) * edge, edge - Math.cos(tilt) * edge - under, -0.12);
      const hand = (side: 1 | -1) => arm(side, [side * 0.27, edge - 0.07, 0.1], [0, 1, 0.15], [0, -0.15, 1], [side, -pull, 0.2 * (1 - pull)], [65, 150, 190, 65, 150, 190, 65, 150, 190, 65, 150, 190, 20, 40, 60, 10], -14);
      rig.strike([hand(-1), hand(1)]);
      look(sway * 0.3, 0.15 - pull * 0.3);
      return {
        edge,
        door: pull ? edge + 2 : edge, // he comes up in front of it
        legs: () => { for (const [end, side] of [["L", 1], ["R", -1]] as const) { swing(`thigh${end}`, 0.1 + Math.cos(beat) * side * busy * 0.22); swing(`shin${end}`, -0.3 - Math.sin(beat) * side * busy * 0.2); }
          // His ankles cross behind him on the way up, his left leg behind the other, far enough apart that they don't go through each other.
          for (const [end, side, knee, down, back] of [["L", 1, 0.08, 0.5, 0.95], ["R", -1, 0.45, 0.9, 0.6]] as const) {
            aim(`thigh${end}`, `shin${end}`, [side * -0.05, -1, knee], pull);
            aim(`shin${end}`, `foot${end}`, [side * -0.55, -down, -back], pull);
          }
        },
      };
    },
    // Stands behind the bottom of the screen and waves now and then.
    corner: (i, come, beat, busy) => {
      const edge = 1.08;
      // His arm comes a few millimetres through his sleeve in this pose: his shirt wins where they are only a few centimetres apart.
      me.traverse((part) => {
        if (part instanceof Mesh && part.material.name === "cloth_black") Object.assign(part.material, { polygonOffset: true, polygonOffsetUnits: -6000 });
      });
      me.position.set(0.04, mix(-1.02, 0, come), 0);
      me.rotation.set(0, -0.12, 0);
      // 8 to 10 lift his arm. From 11 on it is up: upright, halfway and all the way to one side, and the same to the other.
      const swing = ({ 11.5: 0.35, 12: 0.7, 12.5: 0.85, 13: 1, 13.5: -0.35, 14: -0.7, 14.5: -0.85, 15: -1 } as Record<number, number>)[i] ?? 0;
      if (!busy) rig.strike(null);
      else rig.strike([
        waving([-0.5, -0.7, 0.35], -0.04 + swing * 0.36, smooth((i - 7) / 4)),
        arm(1, [0.32, 0.9, 0.04], [0.04, -1, 0.12], [-1, 0, 0], [0.3, 0, -1], 14, 6),
      ]);
      look(-0.25, 0);
      return { edge };
    },
    // Lifts the section above the footer like a barbell: up from a squat with straight arms, a dip to get under it, and then over his head. His hands and his feet stay where they are on it and on the floor.
    lift: (i) => {
      const edge = 2.06;
      const door = edge - LIFT * (1 - i / (SCENES.lift.count - 1)); // goes up evenly, as in the page
      const between = (from: number, to: number) => smooth((door - from) / (to - from));
      const [caught, driven, pressed] = [between(1, 1.4), between(1.4, 1.68), between(1.4, edge)];
      const low = Math.max(0, 1.02 - door); // he comes up as fast as the door, or his arms are too short for it
      const squat = 0.015 + low + 0.17 * (caught - driven);
      const lean = low * 0.9;
      me.rotation.set(lean, 0, 0);
      me.position.set(0, -squat, -0.2 - lean * 0.9);
      const hand = (side: 1 | -1) => arm(side, [side * 0.42, door - 0.05, 0.03], [side * 0.25, 0.3, 1], [0, 1, -0.3], [side, mix(-1, -0.3, pressed), mix(-0.4, 0.3, pressed)], [30, 45, 40, 30, 45, 40, 30, 45, 40, 30, 45, 40, 5, 15, 20, 10], mix(0, -16, pressed));
      rig.strike([hand(-1), hand(1)]);
      if (pressed < 0.9) rig.act("sulk"); // his brows show the effort
      look(0.3 * pressed, -0.5 * (1 - pressed) - lean);
      return { edge, door: edge + 2, legs: () => plant(0.19, 0.2 + squat) };
    },
    gaze: (i) => {
      const edge = inCorner(true);
      const way = i >> 1;
      rig.strike(null);
      look(GAZE.x[way % GAZE.x.length], GAZE.y[Math.floor(way / GAZE.x.length)]);
      return { edge, shut: i % 2 === 1 };
    },
    antics: (i) => {
      const edge = inCorner(false);
      const form = FORMS[Math.min(2, Math.floor(i / 9))];
      const step = i - Math.min(2, Math.floor(i / 9)) * 9;
      rig.strike(null);
      look(-0.25, 0);
      return {
        edge,
        frames: step + 1,
        shut: form === null && step > 2,
        begin: () => {
          if (form !== null) {
            while (rig.flexed !== form) rig.flexAnew();
            rig.act("flex");
            return;
          }
          for (const next of ["carry", "rest"] as const) rig.act(next); // a new start, so that his hands start slowly
          // One hand over his mouth, and the other arm stretches behind his head.
          rig.strike([
            arm(-1, [-0.07, 1.53, 0.27], [0.75, 0.65, 0.05], [0, 0.1, -1], [-0.7, -1, 0.2], [5, 10, 14, 4, 10, 14, 5, 10, 14, 8, 14, 18, 0, 5, 10, 10], 0),
            arm(1, [0.27, 1.82, -0.06], [-0.6, 0.8, -0.1], [0, 0.1, 1], [1, 0.5, 0], 22, -14),
          ]);
          look(0.2, -1.6);
        },
      };
    },
    // 0 to 2 are the take-off: he bends his knees, more, and jumps. From 3 on he flies: upright, his right fist up, the other one at his waist, one knee bent, looking up.
    fly: (i) => {
      const edge = -0.04; // as low as in the corner, so that he takes off from where he stands
      const down = [0.14, 0.32][i];
      if (down) {
        me.rotation.set(down * 0.8, -0.12, 0);
        me.position.set(0.04, -down, -0.2 - down * 0.6);
        const back = (side: 1 | -1) => arm(side, [side * 0.36, 0.95 - down, -0.2 - down], [side * 0.1, -1, -0.2], [-side, 0, 0], [side * 0.5, 0, -1], FIST);
        rig.strike([back(-1), back(1)]);
        look(-0.1, -0.6 - down);
        return { edge, legs: () => plant(0.13, 0.1 + down * 0.5) };
      }
      const beat = ((i - 3) / (SCENES.fly.count - 3)) * Math.PI * 2;
      const [air, bob, kick] = i === 2 ? [0.6, 0, 0] : [1, Math.sin(beat), Math.cos(beat)];
      me.rotation.set(-0.16 * air, 0.2 * air + bob * 0.05, 0.07 * air + bob * 0.03);
      me.position.set(0.04, 0.14 * air, 0);
      rig.strike([
        pose([0.2, mix(1.2, 1.79, (air - 0.6) / 0.4) + bob * 0.012, 0.1], [0, 1, 0.05], [0, -0.1, 1], [1, 0, 0.3], FIST, -18),
        pose([0.33, 0.67 + bob * 0.012, 0.13], [-0.45, -0.25, 0.85], [-0.9, 0.2, -0.4], [1, -0.1, -0.8], FIST, 4),
      ]);
      while (rig.flexed) rig.flexAnew();
      rig.act("flex"); // closes his fists and puts his chest out
      look(-0.35, -2.2);
      return {
        edge,
        legs: () => {
          swing("head", 0.34 * air); // further up than his eyes and neck go
          const local = (way: Spot): Spot => new Vector3(...way).applyQuaternion(me.quaternion).toArray();
          for (const [end, thigh, shin, toes] of [["L", [0.05, -1, -0.06 - kick * 0.03], [0, -1, -0.2 - kick * 0.14], -0.75], ["R", [-0.62 * air, -1, 0.9 * air + kick * 0.1], [0.75 * air, -1, -1.1 * air - kick * 0.2], -0.6]] as const) {
            aim(`thigh${end}`, `shin${end}`, local([...thigh]), 1);
            me.updateMatrixWorld(true);
            aim(`shin${end}`, `foot${end}`, local([...shin]), 1);
            me.updateMatrixWorld(true);
            swing(`foot${end}`, toes); // his toes point down
          }
        },
      };
    },
    // Three poses before he teleports: on one leg with a finger sign, a side lunge with a finger at his lips, and two fingers at his forehead.
    teleport: (i) => {
      const edge = inCorner(false) - 1.12; // as low as in `fly`
      const share = [0.36, 0.8, 1][i % 3];
      const { root, turn, right, left, legR, legL, frown } = POSES[Math.floor(i / 3)];
      me.position.set(...(root.map((far) => far * share) as Spot));
      me.rotation.set(...(turn.map((angle) => angle * share) as Spot));
      rig.strike([toward(right, share), toward(left, share)]);
      if (frown) rig.act("sulk");
      look(0, 0);
      return {
        edge,
        legs: () => {
          for (const [end, to] of [["L", legL], ["R", legR]] as const) {
            step(end, {
              ankle: FEET[end].map((from, k) => mix(from, to.ankle[k], share)) as Spot,
              knee: [0, 0, 1].map((from, k) => mix(from, to.knee[k], share)) as Spot,
              out: to.out * share,
              hangs: to.hangs * share,
            });
          }
        },
      };
    },
    // 0 to 7: from one foot to the other with his fists up. 8 to 15: a finger to the sky, and down across him. 16 and 17 are a third and two thirds of the way to 0.
    dance: (i) => {
      const edge = inCorner(false);
      const share = i > 15 ? (i - 15) / 3 : 1;
      const beat = i > 15 ? 0 : ((i % 8) / 8) * Math.PI * 2;
      const [side, bob] = [Math.sin(beat), (1 - Math.cos(beat * 2)) / 2];
      const disco = i > 7 && i < 16;
      me.position.set(0.04 + side * 0.06, -(0.03 + bob * 0.05) * share, 0);
      me.rotation.set(0, -0.12 + side * 0.22, side * -0.07);
      const up = (1 + Math.cos(beat)) / 2;
      const fist = (way: 1 | -1) => arm(way, [me.position.x + way * 0.27, 1.17 - bob * 0.04 + way * side * 0.13, 0.27], [way * -0.1, 1, 0.1], [-way, 0, 0.2], [way, -1, -0.1], FIST);
      const right = disco ? arm(-1, [mix(0.02, -0.36, up), mix(0.86, 1.68, up), mix(0.34, 0.14, up)], [mix(0.7, -0.45, up), mix(-0.7, 1, up), 0.15], [0, 0, 1], [-1, mix(-0.4, -0.6, up), 0.1], ONE) : fist(-1);
      const left = disco ? arm(1, [me.position.x + 0.27, 0.93 - bob * 0.05, 0.14], [-0.8, -0.5, 0.2], [-0.4, 0, -1], [1, 0, -0.5], FIST) : fist(1);
      rig.strike([toward(right, share), toward(left, share)]);
      look(side * 0.5 - 0.25, disco ? -up : 0);
      return {
        edge,
        legs: () => {
          for (const [end, way] of [["L", 1], ["R", -1]] as const) {
            const lifted = Math.max(0, -way * side);
            step(end, { ankle: [FEET[end][0] + way * 0.05 * share, FEET[end][1] + lifted * 0.07, FEET[end][2]], knee: [way * 0.45, 0, 1], out: 0.3 * share, hangs: lifted * 0.5 });
          }
        },
      };
    },
    // Nods off on his feet: his head sinks to his chest and to one side, and goes up and down a little as he breathes.
    doze: (i) => {
      const edge = inCorner(true);
      const share = smooth((i + 1) / 5);
      const breath = i > 4 ? (i - 5) / 3 : 0;
      me.rotation.set(0.07 * share - breath * 0.02, -0.12, -0.05 * share);
      me.position.set(0.04, -0.02 * share + breath * 0.006, -0.04 * share);
      rig.strike(null);
      look(-0.25 * (1 - share), 0);
      return {
        edge,
        shut: i > 1,
        legs: () => {
          swing("head", -0.5 * share + breath * 0.07);
          me.getObjectByName("head")!.rotateZ(-0.2 * share);
          for (const [end, way] of [["L", 1], ["R", -1]] as const) step(end, { ankle: FEET[end], knee: [way * 0.2, 0, 1], out: 0.15, hangs: 0 });
        },
      };
    },
    // Slides down with both hands on the rope and his feet round it, and swings a little.
    rope: (i) => {
      const sway = Math.sin((i / SCENES.rope.count) * Math.PI * 2);
      me.rotation.set(-0.05, 0.1, sway * 0.03);
      me.position.set(-0.03 + sway * 0.012, 0.12, 0);
      const hold = [65, 150, 190, 65, 150, 190, 65, 150, 190, 65, 150, 190, 20, 40, 60, 10];
      rig.strike([
        arm(-1, [0.16, 1.42, 0.31], [0.8, 0.6, 0.1], [0.5, -0.4, 0.8], [-1, -0.7, 0.2], hold, 0),
        arm(1, [0.28, 1.88, 0.2], [-0.2, 1, 0.1], [-0.7, 0, 0.7], [1, -0.2, 0.2], hold, -12),
      ]);
      look(0.3, -0.4);
      return {
        edge: 0,
        legs: () => {
          step("L", { ankle: [0.32, 0.42 + sway * 0.015, 0.2], knee: [0.9, 0.1, 0.7], out: 0.2, hangs: 0.9 });
          step("R", { ankle: [0.17, 0.33 - sway * 0.015, 0.27], knee: [-0.7, 0.1, 0.8], out: -0.2, hangs: 0.9 });
        },
      };
    },
    // Hangs upside down on a thread, his knees out to the sides, his feet and both hands together at it, and swings a little.
    web: (i) => {
      const sway = Math.sin((i / SCENES.web.count) * Math.PI * 2);
      me.rotation.set(0, 0, Math.PI + sway * 0.03);
      me.position.set(0, 2.03, 0);
      const hold = [65, 150, 190, 65, 150, 190, 65, 150, 190, 65, 150, 190, 20, 40, 60, 10];
      rig.strike([
        arm(-1, [0.085, 1.0, 0.22], [-0.3, 0.95, 0], [-0.8, -0.3, -0.4], [1, -0.4, 0.4], hold, -16),
        arm(1, [-0.075, 1.09, 0.18], [0.3, 0.95, 0], [0.8, -0.3, -0.4], [-1, -0.4, 0.4], hold, -16),
      ]);
      look(0, 0);
      return {
        edge: 0,
        legs: () => { for (const [end, side] of [["L", -1], ["R", 1]] as const) step(end, { ankle: [side * 0.1, 1.3, 0.06], knee: [side, 0, 0.4], out: 0, hangs: 1 }); },
      };
    },
    // As in `fly`, but once he is in the air he looks at where he goes and not at the sky, so that his face shows in the open helmet, and his knees are bent for the glow under his boots.
    armor: (i) => {
      const drawn = act.fly(i, 0, 0, 0);
      if (i < 3) return drawn;
      look(-0.2, -0.5);
      return {
        ...drawn,
        legs: () => {
          drawn.legs!();
          swing("head", -0.3);
          for (const end of ["L", "R"]) { swing(`thigh${end}`, 0.35); swing(`shin${end}`, end === "L" ? -1.05 : -0.55); }
          aim("upperArmR", "foreArmR", [-0.35, 1, 0.1], 1); // clear of his face
        },
      };
    },
  };

  // The lights behind him, that draw a line round him.
  const behind = scene.children.filter((one): one is DirectionalLight => one instanceof DirectionalLight && one.position.z < 0).map((light) => ({ light, full: light.intensity }));
  const random = Math.random;
  let time = 100;
  // Everything on his head hangs on its bone, but for the skin: of that only the part that doesn't bend with his neck counts.
  const head = me.getObjectByName("head")!;
  const scalp: Vector3[] = [];
  me.traverse((part) => {
    if (!(part instanceof SkinnedMesh)) return;
    const { position, skinIndex, skinWeight } = part.geometry.attributes;
    const bone = part.skeleton.bones.findIndex((one) => one === head);
    const place = part.skeleton.boneInverses[bone].clone().multiply(part.bindMatrix);
    for (let k = 0; k < position.count; k++) if (skinIndex.getX(k) === bone && skinWeight.getX(k) > 0.99) scalp.push(new Vector3().fromBufferAttribute(position, k).applyMatrix4(place));
  });
  /** Where his head is in the picture that was just drawn: its middle, as a share of the width, and how many metres its highest point is above the edge. Upside down in `skills` and `web` that is its lowest point. */
  const findHead = (name: Name): [x: number, y: number] => {
    const { size } = SCENES[name];
    const point = new Vector3();
    let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
    const count = (place: Matrix4) => {
      point.applyMatrix4(place).project(camera);
      [left, right, low, high] = [Math.min(left, point.x), Math.max(right, point.x), Math.min(low, point.y), Math.max(high, point.y)];
    };
    for (const spot of scalp) { point.copy(spot); count(head.matrixWorld); }
    head.traverseVisible((part) => {
      if (!(part instanceof Mesh)) return;
      const { position } = part.geometry.attributes;
      for (let k = 0; k < position.count; k++) { point.fromBufferAttribute(position, k); count(part.matrixWorld); }
    });
    const y = ((name === "skills" || name === "web" ? low : high) + 1) / 2;
    return [Number(((left + right) / 4 + 0.5).toFixed(3)), Number((y * (size.above + size.below) - size.below).toFixed(3))];
  };
  /** Leaves picture `index` of a scene on the canvas, and returns where his head is in it. */
  const draw = (name: Name, index: number) => {
    const { size, count, between = [] }: Scene = SCENES[name];
    // One of `between` is half a picture before the second of the two. That holds for a round too, as what he does goes round.
    const i = index < count ? index : between[index - count][1] - 0.5;
    rig.stand(1);
    rig.wear(null);
    rig.act("rest");
    me.rotation.order = "XYZ";
    const come = smooth(Math.min(6, i) / 6);
    const busy = i > 7 ? 1 : 0;
    const beat = busy ? ((i - 8) / 6) * Math.PI * 2 : 0;
    const { edge, door = edge, legs, shut, frames = 0, begin } = act[name](i, come, beat, busy);

    const front = name === "music" ? 0.36 : 0.1;
    ledge.visible = !["projects", "fly", "corner", "gaze", "antics", "teleport", "dance", "doze", "rope", "web", "armor"].includes(name);
    rope.visible = name === "rope";
    ledge.position.set(0, name === "skills" || name === "contact" || name === "lift" ? door + 3 : door - 3, front - 0.5);

    const [top, bottom] = [edge + size.above, edge - size.below];
    camera.position.set(0, (top + bottom) / 2, 7);
    camera.near = 3;
    camera.far = 12;
    camera.aspect = size.width / (top - bottom);
    camera.fov = (2 * Math.atan((top - bottom) / 2 / 7)) / DEG;
    camera.updateProjectionMatrix();

    Math.random = () => 0; // so that the time of his next blink is known: 2.4 seconds on
    time += 10;
    if (shut !== undefined || begin || name === "fly" || name === "armor") {
      const start = Math.ceil((time * 3.2) / Math.PI) * Math.PI / 3.2; // where a pump of his muscles starts
      rig.update(start, true);
      begin?.();
      for (let step = 1; step <= frames * 6; step++) rig.update(start + (step * FRAME) / 6000, false);
      if (shut) rig.update(start + 2.45, false);
    } else {
      rig.update(time, false);
      const blink = i === 7 && !["lift", "teleport", "dance"].includes(name);
      rig.update(time + (blink ? 2.45 : 1), !blink);
    }
    Math.random = random;
    legs?.();
    // Off first: each puts back what he had on.
    suit(null);
    armor(null);
    if (name === "web") suit(i);
    if (name === "armor") armor(i);
    for (const { light, full } of behind) light.intensity = name === "rope" || (name === "teleport" && i > 2 && i < 6) ? full * 0.1 : name === "dance" || name === "lift" || name === "fly" || name === "armor" || name === "web" || name === "teleport" ? full * 0.3 : full; // or they shine on his seat, between his knees
    renderer.render(scene, camera);
    return findHead(name);
  };
  return draw;
}
