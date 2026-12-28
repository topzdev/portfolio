import {
  BufferAttribute, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
  type BufferGeometry, type Material, type Object3D,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* The shapes come from scripts/sculpt-me.py. 1 unit is 100px of the flat memoji, and the eye line is y=0. */

const EYE = { x: 0.46, z: 0.5, r: 0.32 };
const FRAME = { top: 2.2, bottom: -3.13 };

export type Mood = "hold" | "type" | "think";

/** What he does when nobody asks for anything, and for how many seconds. */
const LOOP: [Mood, number][] = [["type", 6], ["think", 4], ["type", 5], ["hold", 4]];

/* Where the right wrist goes and how the hand turns there. The left hand mirrors it. */
const HOLD = { at: new Vector3(1.44, -2.72, 0.68), turn: new Vector3() };
const TYPE = { at: new Vector3(1.0, -1.93, 0.5), turn: new Vector3(0.15, 0, 1.35) };
const CHIN = { at: new Vector3(0.66, -1.81, 0.66), turn: new Vector3(0, 0, 0.2) };
const SHOULDER = new Vector3(1.12, -1.95, -0.32);
const ELBOW_OUT = new Vector3(0.75, -1, 0.1);
const [UPPER, LOWER] = [1.1, 0.95];

/** A sleeve: rings along a curve from the shoulder, past the elbow, to the cuff. Rebuilt as the arm moves. */
function createSleeve(material: Material) {
  const [around, along] = [20, 24];
  const geometry = new CylinderGeometry(1, 1, 1, around, along, true);
  const place = geometry.attributes.position as BufferAttribute;
  const normal = geometry.attributes.normal as BufferAttribute;
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const [reach, elbow, bend, point, tangent, side, up, out] = Array.from({ length: 8 }, () => new Vector3());
  const bendTo = (shoulder: Vector3, wrist: Vector3, outward: Vector3) => {
    reach.subVectors(wrist, shoulder);
    const length = Math.min(reach.length(), UPPER + LOWER - 0.01);
    reach.normalize();
    const forward = (UPPER ** 2 - LOWER ** 2 + length ** 2) / (2 * length);
    out.copy(outward).addScaledVector(reach, -outward.dot(reach)).normalize();
    elbow.copy(shoulder).addScaledVector(reach, forward).addScaledVector(out, Math.sqrt(Math.max(0, UPPER ** 2 - forward ** 2)));
    bend.addVectors(shoulder, wrist).multiplyScalar(-0.25).addScaledVector(elbow, 1.5);
    side.crossVectors(reach, out).normalize();
    for (let ring = 0; ring <= along; ring++) {
      const t = Math.min(1, ring / (along - 1)) * 0.93; // stops short of the wrist, so the end stays inside the hand
      point.copy(shoulder).multiplyScalar((1 - t) ** 2).addScaledVector(bend, 2 * t * (1 - t)).addScaledVector(wrist, t * t);
      tangent.copy(shoulder).multiplyScalar(t - 1).addScaledVector(bend, 1 - 2 * t).addScaledVector(wrist, t).normalize();
      up.crossVectors(tangent, side);
      const radius = ring === along ? 0 : 0.36 - 0.14 * t + (t > 0.82 ? 0.03 : 0);
      for (let step = 0; step <= around; step++) {
        const angle = (step / around) * Math.PI * 2;
        out.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
        const index = ring * (around + 1) + step;
        normal.setXYZ(index, out.x, out.y, out.z);
        place.setXYZ(index, point.x + out.x * radius, point.y + out.y * radius, point.z + out.z * radius);
      }
    }
    place.needsUpdate = normal.needsUpdate = true;
  };
  return { mesh, bendTo };
}

export type Me = Awaited<ReturnType<typeof createMe>>;

export async function createMe(canvas: HTMLCanvasElement, still: boolean) {
  const [{ scene: model }, logo] = await Promise.all([
    new GLTFLoader().loadAsync("/memoji/me.glb"),
    new TextureLoader().loadAsync("/topzdev-logo.svg"),
  ]);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.06).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.42;
  const key = new DirectionalLight("#fff3e2", 1.35);
  key.position.set(-2.5, 4, 6);
  const rim = new DirectionalLight("#bfe3ff", 1.1);
  rim.position.set(4, 2.5, -3);
  scene.add(new HemisphereLight("#ffffff", "#f0cdb4", 0.85), key, rim);

  const camera = new PerspectiveCamera(16, 1, 1, 60);
  const me = new Group();
  const head = new Group();
  const body = new Group();
  me.add(body, head);
  scene.add(me);

  const matte = (options: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial({ roughness: 0.6, ...options });
  const materials: Record<string, MeshStandardMaterial> = {
    skin: matte({ vertexColors: true, roughness: 0.52 }),
    hair: matte({ vertexColors: true, roughness: 0.62 }),
    top: matte({ vertexColors: true, roughness: 0.82 }),
  };

  const parts: Record<string, Mesh> = {};
  for (const child of [...model.children] as Mesh[]) {
    parts[child.name] = child;
    child.material = materials[child.name === "top" ? "top" : /hair|brow|mouth/.test(child.name) ? "hair" : "skin"];
    (/neck|top|hand/.test(child.name) ? body : head).add(child);
  }

  const cloth = matte({ color: "#2b2c31", roughness: 0.82 });
  const arms = [-1, 1].map((side) => {
    const hand = new Group();
    hand.position.copy(HOLD.at).setX(side * HOLD.at.x);
    body.add(hand);
    hand.attach(parts[side < 0 ? "handLeft" : "handRight"]);
    const sleeve = createSleeve(cloth);
    body.add(sleeve.mesh);
    return { side, hand, sleeve, shoulder: SHOULDER.clone().setX(side * SHOULDER.x), outward: ELBOW_OUT.clone().setX(side * ELBOW_OUT.x) };
  });

  /* Thought bubble, shown while thinking. */
  const thought = new Group();
  const white = matte({ color: "#ffffff", roughness: 0.7 });
  const puffs = [[1.3, 1.02, 0.06], [1.45, 1.22, 0.1], [1.5, 1.68, 0.26], [1.8, 1.8, 0.3], [2.02, 1.64, 0.22], [1.76, 1.6, 0.28]].map(([x, y, radius]) => {
    const puff = new Mesh(new SphereGeometry(radius, 28, 20), white);
    puff.position.set(x, y, 0);
    thought.add(puff);
    return puff;
  });
  const dots = [1.56, 1.76, 1.96].map((x) => {
    const mesh = new Mesh(new SphereGeometry(0.055, 16, 12), matte({ color: "#0570b5" }));
    mesh.position.set(x, 1.7, 0.36);
    thought.add(mesh);
    return mesh;
  });
  me.add(thought);

  /* Eyes: a ball with the iris and pupil as caps on its surface, and a lid that swings down over it. */
  const dot = (radius: number, angle: number, color: string, roughness = 0.25) => {
    const mesh = new Mesh(new SphereGeometry(radius, 40, 16, 0, Math.PI * 2, 0, angle), matte({ color, roughness }));
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const eyes = [-1, 1].map((side) => {
    const socket = new Group();
    socket.position.set(side * EYE.x, 0, EYE.z);
    const ball = new Group();
    ball.add(
      new Mesh(new SphereGeometry(EYE.r, 40, 28), matte({ color: "#f4f3ee", roughness: 0.3 })),
      dot(EYE.r + 0.002, 0.6, "#2f302b"),
      dot(EYE.r + 0.004, 0.54, "#5a5b52"),
      dot(EYE.r + 0.006, 0.38, "#060606"),
    );
    const shine = new Mesh(new CircleGeometry(0.042, 20), new MeshBasicMaterial({ color: "#ffffff" }));
    shine.position.set(-0.058, 0.062, EYE.r + 0.012);
    const lid = new Mesh(new SphereGeometry(EYE.r + 0.022, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), matte({ color: "#dca67c", roughness: 0.55 }));
    socket.add(ball, shine, lid);
    head.add(socket);
    return { ball, shine, lid };
  });

  /* Laptop, lid towards the visitor. */
  const laptop = new Group();
  const silver = matte({ color: "#a9adb4", metalness: 0.35, roughness: 0.42 });
  const [w, h, corner, bevel] = [1.18, 0.74, 0.12, 0.02];
  const outline = new Shape();
  outline.absarc(w - corner, h - corner, corner, 0, Math.PI / 2);
  outline.absarc(corner - w, h - corner, corner, Math.PI / 2, Math.PI);
  outline.absarc(corner - w, corner - h, corner, Math.PI, Math.PI * 1.5);
  outline.absarc(w - corner, corner - h, corner, Math.PI * 1.5, Math.PI * 2);
  const lid = new Mesh(new ExtrudeGeometry(outline, { depth: 0.03, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 12 }), silver);
  lid.position.z = -0.015;
  logo.colorSpace = SRGBColorSpace;
  logo.anisotropy = 4;
  const badge = new Mesh(new PlaneGeometry(0.38, 0.395), matte({ map: logo, transparent: true, roughness: 0.4 }));
  badge.position.set(0, 0.06, 0.04);
  laptop.add(lid, badge);
  laptop.position.set(0, -2.27, 0.99);
  laptop.rotation.x = -0.03;
  body.add(laptop);

  /* Glasses: dark along the top, thin metal below, clear lenses. */
  const glasses = new Group();
  const dark = matte({ color: "#17151a", roughness: 0.3 });
  const metal = matte({ color: "#8d8a86", metalness: 0.6, roughness: 0.3 });
  const glass = matte({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false });
  const wire = (points: Vector3[], radius: number, material: Material, closed = false) =>
    new Mesh(new TubeGeometry(new CatmullRomCurve3(points, closed), 48, radius, 10, closed), material);
  for (const side of [-1, 1]) {
    const lens = new Group();
    lens.position.set(side * 0.47, -0.02, 0.98);
    lens.rotation.y = side * 0.16;
    // A rounded box shape, a little narrower at the bottom.
    const edge = Array.from({ length: 32 }, (_, index) => {
      const [x, y] = [Math.cos((index / 32) * Math.PI * 2), Math.sin((index / 32) * Math.PI * 2)];
      return new Vector3(Math.sign(x) * Math.abs(x) ** 0.72 * (0.35 + 0.03 * y), Math.sign(y) * Math.abs(y) ** 0.8 * 0.285, 0);
    });
    const brow = edge.slice(0, 17);
    lens.add(wire(edge, 0.016, metal, true), wire(brow, 0.036, dark), new Mesh(new ShapeGeometry(new Shape(edge.map(({ x, y }) => new Vector2(x, y)))), glass));
    for (const end of [brow[0], brow[16]]) {
      const cap = new Mesh(new SphereGeometry(0.036, 12, 8), dark);
      cap.position.copy(end);
      lens.add(cap);
    }
    const arm = [[0.8, 0.12, 0.93], [0.93, 0.13, 0.78], [1.02, 0.1, 0.4], [1.04, 0.05, 0.02], [1.02, -0.1, -0.2]].map(([x, y, z]) => new Vector3(side * x, y, z));
    glasses.add(lens, wire(arm, 0.026, dark));
  }
  glasses.add(wire([[-0.14, 0.06, 1.03], [0, 0.1, 1.06], [0.14, 0.06, 1.03]].map(([x, y, z]) => new Vector3(x, y, z)), 0.024, metal));
  head.add(glasses);

  /* Headphones, on while music plays. */
  const headphones = new Group();
  const yellow = matte({ color: "#ffc400", roughness: 0.4 });
  const band = new Mesh(new TorusGeometry(1.2, 0.07, 14, 60, Math.PI), yellow);
  band.scale.y = 1.6;
  band.position.set(0, 0.05, -0.12);
  headphones.add(band);
  for (const side of [-1, 1]) {
    const cup = new Mesh(new RoundedBoxGeometry(0.3, 0.66, 0.56, 6, 0.14), yellow);
    cup.position.set(side * 1.2, -0.12, -0.08);
    const stripe = new Mesh(new RoundedBoxGeometry(0.06, 0.4, 0.3, 4, 0.03), matte({ color: "#0570b5" }));
    stripe.position.set(side * 1.35, -0.12, -0.08);
    headphones.add(cup, stripe);
  }
  headphones.visible = false;
  head.add(headphones);

  const mouthWidth = parts.mouth.scale.x;
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let blinkAt = 2.5;
  let tapAt = -10;
  let mood: Mood = "hold";
  let step = LOOP.length - 1;
  let until = 0;
  let last = 0;
  const busy = { type: 0, think: 0 };
  const act = (next: Mood, seconds: number, time: number) => {
    mood = next;
    until = time + seconds;
    step = LOOP.findIndex(([name]) => name === next);
  };
  const [wrist, turn] = [new Vector3(), new Vector3()];

  const moveArms = (time: number) => {
    const { type, think } = busy;
    const work = Math.min(1, type + think);
    laptop.position.y = -2.27 - 0.5 * work;
    laptop.position.z = 0.99 + 0.26 * work;
    laptop.rotation.x = -0.03 - 0.05 * work;
    for (const { side, hand, sleeve, shoulder, outward } of arms) {
      const chin = side > 0 ? think : 0;
      const keys = work - chin;
      wrist.copy(HOLD.at).multiplyScalar(1 - work).addScaledVector(TYPE.at, keys).addScaledVector(CHIN.at, chin);
      turn.copy(TYPE.turn).multiplyScalar(keys).addScaledVector(CHIN.turn, chin);
      // Out around the edge of the lid, so the fingers never pass through it.
      wrist.x += Math.sin(work * Math.PI) * 0.75;
      const press = Math.sin(time * 15 + (side > 0 ? Math.PI : 0)) * type;
      wrist.y += press * 0.07;
      wrist.x += Math.sin(time * 2.3 + side) * 0.05 * type;
      turn.z += press * 0.1;
      wrist.x *= side;
      hand.position.copy(wrist);
      hand.rotation.set(turn.x, turn.y * side, turn.z * side);
      sleeve.bendTo(shoulder, wrist, outward);
    }
    thought.visible = think > 0.02;
    puffs.forEach((puff, index) => puff.scale.setScalar(Math.max(0.001, Math.min(1, think * 2.4 - index * 0.25))));
    dots.forEach((mesh, index) => {
      mesh.scale.setScalar(Math.max(0.001, think * 2 - 1));
      mesh.position.y = 1.7 + Math.max(0, Math.sin(time * 5 - index * 0.8)) * 0.06;
    });
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const middle = (FRAME.top + FRAME.bottom) / 2;
    const distance = (FRAME.top - FRAME.bottom) / 2 / Math.tan((camera.fov * Math.PI) / 360) + 0.6;
    camera.position.set(0, middle, distance);
    camera.lookAt(0, middle, 0);
    camera.updateProjectionMatrix();
  };

  const render = (time: number) => {
    now.x += (target.x - now.x) * 0.1;
    now.y += (target.y - now.y) * 0.1;
    if (!still && time > until) {
      step = (step + 1) % LOOP.length;
      mood = LOOP[step][0];
      until = time + LOOP[step][1];
    }
    const ease = 1 - Math.exp(-Math.min(0.1, Math.max(0, time - last)) * 7);
    last = time;
    busy.type += ((mood === "type" ? 1 : 0) - busy.type) * ease;
    busy.think += ((mood === "think" ? 1 : 0) - busy.think) * ease;
    const { type, think } = busy;
    moveArms(time);
    // Eyes on the screen while typing, up at the thought while thinking, otherwise on the visitor.
    const free = 1 - 0.75 * Math.min(1, type + think);
    const gaze = { x: now.x * free + Math.sin(time * 1.7) * 0.22 * type + 0.75 * think, y: now.y * free + 1.05 * type - 0.95 * think };
    const tap = Math.max(0, 1 - (time - tapAt) / 0.7);
    const pop = Math.sin(tap * Math.PI);
    head.rotation.set(gaze.y * 0.13, gaze.x * 0.3, still ? 0 : Math.sin(time * 0.9) * 0.012 + pop * 0.09 - think * 0.07);
    head.position.y = still ? 0 : Math.sin(time * 1.6) * 0.012 + pop * 0.08 + (headphones.visible ? Math.abs(Math.sin(time * 4)) * -0.03 : 0);
    body.rotation.y = now.x * 0.06;
    if (time > blinkAt + 0.18) blinkAt = time + 2.4 + Math.random() * 3;
    const shut = still ? 0 : Math.sin(Math.min(1, Math.max(0, (time - blinkAt) / 0.18)) * Math.PI);
    for (const { ball, shine, lid } of eyes) {
      ball.rotation.set(gaze.y * 0.3, gaze.x * 0.42, 0);
      shine.position.x = -0.058 + gaze.x * 0.11;
      shine.position.y = 0.062 - gaze.y * 0.08;
      lid.rotation.x = -0.78 + type * 0.3 + shut * (1.9 - type * 0.3);
      shine.visible = shut < 0.35;
    }
    parts.browLeft.position.y = pop * 0.1 + think * 0.02;
    parts.browRight.position.y = pop * 0.1 + think * 0.11;
    parts.mouth.scale.x = mouthWidth * (1 - think * 0.4);
    renderer.render(scene, camera);
  };

  resize();
  return {
    me,
    render,
    resize,
    look: (x: number, y: number) => Object.assign(target, { x, y }),
    act,
    /** A little hop, and on to the next thing. */
    tap: (time: number) => { tapAt = time; until = 0; },
    listen: (on: boolean) => { headphones.visible = on; },
    dispose: () => {
      scene.traverse((item: Object3D) => {
        const mesh = item as Mesh<BufferGeometry, Material>;
        mesh.geometry?.dispose();
        mesh.material?.dispose();
      });
      logo.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
