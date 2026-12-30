// The page that scripts/render-covers.mjs opens.
import { BufferAttribute, Color, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, PointLight, Quaternion, Scene, WebGLRenderer, type Object3D } from "three";
import { buildMe, LAP, type Action, type Me } from "../components/draft/buildMe";
import { createHome } from "../components/draft/setup/home";
import { createSetup } from "../components/draft/setup/scene";
import { profile } from "../lib/data/profile";
import { furnish } from "../components/draft/setup/furnish";
import { picture } from "../components/draft/setup/kit";
import { lightRoom } from "../components/draft/setup/light";
import { setLight } from "../components/draft/setup/rgb";
import { SETUP_STILLS, STILLS } from "../components/draft/stills";
import { createArms } from "./render-me.scenes";

type Spot = [x: number, y: number, z: number];
type Pen = CanvasRenderingContext2D;
/** Clay is everything in one grey material, and lines are only the edges of the shapes. */
type Look = "night" | "day" | "clay" | "lines";
type Shot = {
  file: string;
  from: Spot;
  to: Spot;
  /** How wide the camera sees, in degrees. */
  fov: number;
  /** Without the name on the wall, where it would be cut off. */
  bare?: boolean;
  /** How it is drawn, at night when left out. More than one are put side by side, each a strip of the same view. */
  looks?: Look[];
  /** Where he sits (x, z and which way he faces) and what he does. Without it he and his chair are out of the picture. */
  me?: [x: number, z: number, turn: number, act: Action];
  /** The link preview: the desk moves to the right, and the name, brand and job are written on the left. */
  words?: boolean;
  /** The PageSpeed result on the left, with the desk moved to the right. */
  score?: boolean;
  /** An older picture of him for the left half. The 3D view moves to the right half. */
  then?: string;
};

const SHOTS: Shot[] = [
  { file: "then-and-now.jpg", from: [-0.05, 1.5, 2.75], to: [-0.05, 1.36, 1.6], fov: 38, bare: true, me: [-0.05, 1.6, Math.PI, "rest"], then: "/blog/memoji-then.png" },
  { file: "how-i-made-my-2027-portfolio.jpg", from: [-0.75, 1.55, 1.7], to: [0.0, 1.02, -0.05], fov: 36, bare: true, me: [-0.05, 0.56, 0, "type"] },
  { file: "pagespeed-100-with-a-3d-desk.jpg", from: [1.7, 1.45, 1.35], to: [-0.12, 1.1, 0], fov: 34, bare: true, score: true, me: [-0.05, 0.56, 0, "type"] },
  { file: "real-desk-3d-portfolio.jpg", from: [0.75, 1.6, 2.65], to: [0.08, 1.05, 0], fov: 34, me: [-0.45, 0.95, 2.9, "rest"] },
  { file: "faster-3d-website-on-phones.jpg", from: [-0.12, 0.98, 0.5], to: [0.1, 0.84, 0.04], fov: 28 },
  { file: "building-with-ai-coding-tools.jpg", from: [0.72, 1.42, 1.25], to: [-0.12, 1.0, -0.1], fov: 38, bare: true, me: [-0.05, 0.56, 0, "type"] },
  { file: "my-desk-setup.jpg", from: [0.95, 1.7, 1.55], to: [0.1, 0.87, -0.05], fov: 36, bare: true },
  { file: "freelance-to-full-time.jpg", from: [1.02, 1.14, 0.72], to: [1.14, 0.95, -0.2], fov: 27 },
  { file: "desk-steps.jpg", from: [0.3, 1.6, 2.9], to: [0.12, 1.0, 0], fov: 32, looks: ["lines", "clay", "day"] },
  { file: "desk-day-night.jpg", from: [0.3, 1.6, 2.9], to: [0.12, 1.0, 0], fov: 32, looks: ["day", "night"] },
  { file: "pc-night.jpg", from: [0.3, 1.2, 0.95], to: [0.66, 0.95, 0], fov: 34 },
  { file: "seo-cover.jpg", from: [-0.75, 1.48, 2.8], to: [0.34, 0.92, 0], fov: 31, bare: true, words: true, me: [-0.05, 1.17, 2.4, "rest"] },
];

/** Big enough to read when a chat app shows the picture 300 pixels wide. Drawn at twice 1200 x 630. */
function words(pen: OffscreenCanvasRenderingContext2D, width: number, height: number) {
  const shade = pen.createLinearGradient(0, 0, width * 0.62, 0);
  shade.addColorStop(0, "rgba(9,15,22,.97)");
  shade.addColorStop(0.65, "rgba(9,15,22,.85)");
  shade.addColorStop(1, "rgba(9,15,22,0)");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, width, height);
  const line = (text: string, y: number, size: number, weight: number, color: string) => {
    pen.fillStyle = color;
    pen.font = `${weight} ${size}px Figtree`;
    pen.fillText(text, 130, y);
  };
  const [first, ...rest] = profile.name.split(" ");
  line(first, 450, 210, 800, "#ffffff");
  line(rest.join(" "), 660, 210, 800, "#ffffff");
  line(profile.title, 830, 84, 600, "#dbe7f2");
  line("topz.dev", 1020, 96, 800, "#62bff6");
}

/** The home page's PageSpeed score of 30 December 2026. Kept inside the middle 4:3 (x 360 to 2040), which is all the blog list shows on a phone. */
function score(pen: OffscreenCanvasRenderingContext2D, width: number, height: number) {
  const shade = pen.createLinearGradient(0, 0, width * 0.62, 0);
  shade.addColorStop(0, "rgba(9,15,22,.97)");
  shade.addColorStop(0.65, "rgba(9,15,22,.9)");
  shade.addColorStop(1, "rgba(9,15,22,0)");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, width, height);
  pen.textAlign = "center";
  const line = (text: string, y: number, size: number, weight: number, color: string) => {
    pen.fillStyle = color;
    pen.font = `${weight} ${size}px Figtree`;
    pen.fillText(text, 750, y);
  };
  pen.beginPath();
  pen.arc(750, 450, 300, 0, Math.PI * 2);
  pen.fillStyle = "#0b2a20";
  pen.fill();
  pen.strokeStyle = "#0cce6b";
  pen.lineWidth = 56;
  pen.stroke();
  line("100", 540, 260, 800, "#ffffff");
  line("PageSpeed", 930, 130, 800, "#ffffff");
  line("Home page · 30 Dec 2026", 1035, 56, 600, "#dbe7f2");
  line("Mobile and desktop", 1110, 56, 600, "#dbe7f2");
  pen.textAlign = "start";
}

const COLORS = ["#62bff6", "#ffd600", "#9fe3c0", "#f0a6b8", "#b9a5ff"];

/** Lines that look like code, but say nothing. Always the same ones, so a new run gives the same picture. */
function code(pen: Pen, x: number, y: number, size: number, lines: number) {
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  let deep = 0;
  for (let i = 0; i < lines; i++) {
    deep = Math.max(0, Math.min(4, deep + Math.round(next() * 2.4 - 1.2)));
    let left = x + deep * size * 2;
    pen.fillStyle = "#33465a";
    pen.fillRect(x - size * 3, y, size * 1.1, size * 0.7);
    if (next() > 0.12)
      for (let word = 0; word < 2 + next() * 4; word++) {
        const long = size * (1.5 + next() * 5);
        pen.fillStyle = next() > 0.45 ? "#c9d6e2" : COLORS[Math.floor(next() * COLORS.length)];
        pen.beginPath();
        pen.roundRect(left, y, long, size * 0.7, size * 0.3);
        pen.fill();
        left += long + size * 0.8;
      }
    y += size * 1.9;
  }
}

const wide = () => picture(2560, 1072, (pen, width, height) => {
  pen.fillStyle = "#0e151d";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "#15222f";
  pen.fillRect(0, 0, 360, height);
  pen.fillRect(0, 0, width, 60);
  for (let i = 0; i < 14; i++) {
    pen.fillStyle = i === 3 ? "#0993e5" : "#3b5066";
    pen.beginPath();
    pen.roundRect(50 + (i % 4 ? 36 : 0), 110 + i * 58, 130 + ((i * 67) % 110), 18, 9);
    pen.fill();
  }
  code(pen, 480, 120, 25, 20);
  // Next to the code: a list of checks, all ticked but the last.
  pen.fillStyle = "#121c27";
  pen.fillRect(1640, 60, 920, height - 60);
  for (let i = 0; i < 6; i++) {
    const y = 180 + i * 138;
    pen.fillStyle = "#1c2c3c";
    pen.beginPath();
    pen.roundRect(1710, y - 48, 780, 104, 24);
    pen.fill();
    pen.fillStyle = i < 5 ? "#3fbf8a" : "#ffd600";
    pen.beginPath();
    pen.arc(1772, y + 4, 26, 0, Math.PI * 2);
    pen.fill();
    if (i < 5) {
      pen.strokeStyle = "#0e151d";
      pen.lineWidth = 7;
      pen.beginPath();
      pen.moveTo(1760, y + 5);
      pen.lineTo(1769, y + 14);
      pen.lineTo(1785, y - 6);
      pen.stroke();
    }
    pen.fillStyle = "#c9d6e2";
    pen.beginPath();
    pen.roundRect(1830, y - 7, 300 + ((i * 131) % 260), 22, 11);
    pen.fill();
  }
});

const tall = () => picture(540, 960, (pen, width, height) => {
  const sky = pen.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, "#0570b5");
  sky.addColorStop(1, "#151e29");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, width, height);
  code(pen, 90, 60, 15, 30);
});

/** A page that is still loading: a little desk, words and a bar that is part of the way. */
const phone = () => picture(726, 1536, (pen, width, height) => {
  const sky = pen.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0993e5");
  sky.addColorStop(1, "#0b2f4c");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, width, height);
  const bar = (color: string, x: number, y: number, w: number, h: number) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, y, w, h, Math.min(w, h) / 2.4);
    pen.fill();
  };
  bar("#ffffff", 90, 230, 480, 62);
  bar("#ffffff", 90, 322, 330, 62);
  bar("rgba(255,255,255,.55)", 90, 430, 420, 28);
  bar("#10202e", 150, 600, 426, 210);
  bar("#62bff6", 172, 622, 382, 166);
  bar("#10202e", 345, 805, 36, 70);
  bar("#c98a5a", 80, 870, 566, 36);
  bar("#10202e", 130, 900, 26, 190);
  bar("#10202e", 570, 900, 26, 190);
  bar("rgba(255,255,255,.25)", 90, 1230, 546, 40);
  bar("#ffd600", 90, 1230, 400, 40);
});

const only = new URLSearchParams(location.search).get("only")?.split(",").filter(Boolean) ?? [];
const named = (file: string) => only.some((name) => file.startsWith(name));
const wanted = (file: string) => !only.length || named(file);

/** The pictures that show while the home page gets its 3D ready: its first moment, made in the same order as in DeskScene.tsx. */
async function drawStills() {
  for (const { name, shape, widths } of STILLS)
    for (const look of ["day", "night"]) {
      const file = `home-${look}-${name}`;
      if (!named(file)) continue;
      // Drawn bigger than the biggest file, up to the 33 million dots that Chrome draws at most: shrinking it smooths the edges.
      const width = Math.floor(Math.min(8192, Math.max(...widths) * 2, Math.sqrt(33.18e6 * shape)));
      const height = Math.round(width / shape);
      const canvas = document.createElement("canvas");
      const home = await createHome(canvas, { small: false, onPick() {}, onHover() {}, onProgress() {} });
      home.resize(width, height, 1);
      const gl = home.renderer.getContext();
      if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) throw new Error(`${file}: this browser draws at most ${gl.drawingBufferWidth} x ${gl.drawingBufferHeight}`);
      home.night(look === "night");
      home.update(0, true);
      await home.ready();
      home.render(0);
      await new Promise((done) => setTimeout(done, 1500)); // the town outside the window is drawn once it has been in a picture
      home.render(0);
      const body = await new Promise<Blob | null>((done) => canvas.toBlob(done));
      await fetch(`/${file}`, { method: "POST", body });
      home.dispose();
      home.renderer.forceContextLoss();
    }
  for (const { name, shape, widths } of SETUP_STILLS) {
    const file = `home-setup-${name}`;
    if (!named(file)) continue;
    const width = Math.min(8192, Math.max(...widths) * 2);
    const canvas = document.createElement("canvas");
    const setup = await createSetup(canvas);
    setup.resize(width, Math.round(width / shape));
    setup.night(true);
    setup.look("all");
    await setup.ready(new AbortController().signal);
    setup.render(0);
    await new Promise((done) => setTimeout(done, 1500)); // as above
    setup.render(0);
    const body = await new Promise<Blob | null>((done) => canvas.toBlob(done));
    await fetch(`/${file}`, { method: "POST", body });
    setup.dispose();
    setup.renderer.forceContextLoss();
  }
}

/* The video for sharing: he codes, turns round, waves and goes back to his code. Its end runs on into its start. */
const FPS = 30, SECONDS = 7;
/** When he turns to the visitor, waves and turns back: from and to, in seconds. */
const TURN = [0.9, 2.1], WAVE = [1.9, 4.6], BACK = [4.7, 5.9];
const during = ([from, to]: number[], time: number) => MathUtils.smootherstep(time, from, to);

/** The words over the tall picture, 1080 x 1920. The name starts close to the top, where the bar of a story app may touch it: lower down left an empty band. */
function tallWords(pen: OffscreenCanvasRenderingContext2D) {
  const shade = pen.createLinearGradient(0, 0, 0, 855);
  shade.addColorStop(0, "rgba(9,15,22,.95)");
  shade.addColorStop(0.7, "rgba(9,15,22,.75)");
  shade.addColorStop(1, "rgba(9,15,22,0)");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, 1080, 855);
  const line = (text: string, y: number, size: number, weight: number, color: string) => {
    pen.fillStyle = color;
    pen.font = `${weight} ${size}px Figtree`;
    pen.fillText(text, 84, y);
  };
  const [first, ...rest] = profile.name.split(" ");
  line(first, 255, 168, 800, "#ffffff");
  line(rest.join(" "), 420, 168, 800, "#ffffff");
  line(profile.title, 523, 66, 600, "#dbe7f2");
  line("topz.dev", 635, 84, 800, "#62bff6");
}

/** A smile, next to the frown of buildMe.ts: his mouth gets wider, its corners go up and his brows with them. Call what this returns after each update, with 0 to 1. */
function createSmile(me: Object3D) {
  const [mouth, brows] = ["mouth", "brows"].map((name) => me.getObjectByName(name) as Mesh);
  const spots = mouth.geometry.attributes.position;
  const { scale } = mouth;
  const moved = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    const x = spots.getX(i) * scale.x;
    // Back along the curve of his face as it gets wider.
    moved.set([(x * 0.12) / scale.x, (1.5 * x * x - 0.09) / scale.y, (0.02 - 0.1 * x * x) / scale.z], i * 3);
  }
  mouth.geometry.morphAttributes.position!.push(new BufferAttribute(moved, 3));
  mouth.updateMorphTargets();
  return (much: number) => {
    mouth.morphTargetInfluences![1] = much;
    brows.position.y += much * 0.035;
  };
}

async function drawVideo(scene: Scene, renderer: WebGLRenderer, light: ReturnType<typeof lightRoom>, front: PointLight, items: Awaited<ReturnType<typeof furnish>>, rig: Me) {
  const { me } = rig;
  const count = FPS * SECONDS, join = FPS / 2;
  renderer.setSize(2160, 3840, false); // twice the size, so shrinking it smooths the edges
  const camera = new PerspectiveCamera(50, 1080 / 1920, 0.02, 30);
  camera.position.set(-1.4, 1.6, 2.75);
  camera.lookAt(-0.02, 1.27, 0.2);
  camera.setViewOffset(1080, 1920, 0, 145, 1080, 1920); // up, so he stays right under the words
  const sheet = new OffscreenCanvas(1080, 1920);
  const pen = sheet.getContext("2d")!;
  pen.imageSmoothingQuality = "high";
  await Promise.all([800, 600].map((weight) => document.fonts.load(`${weight} 100px Figtree`)));

  items.sign.visible = items.pc.getObjectByName("pet")!.visible = false; // the pet is a lookalike of someone else's mascot
  items.chair.traverse((part) => { part.castShadow = false; }); // it moves, and the shadows are drawn once
  light.night(true);
  front.intensity = 2.3;
  items.window.userData.night(true);
  scene.background = new Color("#0e151d");
  for (const item of Object.values(items)) item.userData.update?.(3);
  Math.random = () => 0.5; // when he blinks: the same in every run

  // His raised arm comes a little through his sleeve, as in the corner of the page: his shirt wins.
  me.traverse((part) => {
    if (part instanceof Mesh && part.material.name === "cloth_black") Object.assign(part.material, { polygonOffset: true, polygonOffsetUnits: -6000 });
  });
  const { waving } = createArms(me);
  const smile = createSmile(me);
  const parts: Object3D[] = [];
  me.traverse((part) => { if (part !== me) parts.push(part); }); // his own turn is set above, by its angles
  const lead: Quaternion[][] = [];
  // He starts before the first picture. Over the last ones he goes from how he is to how he was then, so the first picture follows the last.
  for (let i = -2 * join; i < count; i++) {
    const time = i / FPS;
    const turned = during(TURN, time) - during(BACK, time);
    const rolled = during([TURN[0] - 0.2, TURN[1] - 0.4], time) - during([BACK[0] + 0.4, BACK[1] + 0.2], time); // his knees leave the desk first and come back last
    const [x, z, turn] = [MathUtils.lerp(-0.05, -0.36, rolled), MathUtils.lerp(0.56, 0.98, rolled), 2.45 * turned];
    me.position.set(x, 0, z);
    items.chair.position.set(x + Math.sin(turn) * 0.05, 0, z + Math.cos(turn) * 0.05);
    items.chair.rotation.y = turn;
    const waves = time > WAVE[0] && time < WAVE[1];
    if (waves) {
      // As in the corner of the page, whatever way he faces: seen from the visitor.
      me.rotation.y = Math.PI + turn - Math.atan2(camera.position.x - x, camera.position.z - z);
      const lifted = MathUtils.smoothstep(time, WAVE[0], WAVE[0] + 0.5);
      const swing = Math.sin((time - WAVE[0] - 0.4) * 8.6) * MathUtils.smoothstep(time, WAVE[0] + 0.4, WAVE[0] + 0.7);
      rig.strike([waving([-0.5, -0.7, 0.35], -0.04 + swing * 0.5, lifted, false), LAP]);
    } else rig.strike(null);
    me.rotation.y = Math.PI + turn;
    me.updateMatrixWorld(true);
    rig.act(time > TURN[0] - 0.2 && time < BACK[1] ? "rest" : "type");
    rig.watch(camera.position);
    rig.update(10 + time, false);
    smile(during([TURN[0] + 0.6, TURN[1] + 0.2], time) - during([BACK[0] + 0.2, BACK[1]], time));
    if (i < 0) {
      lead[i + count] = parts.map(({ quaternion }) => quaternion.clone());
      continue;
    }
    if (i >= count - join) parts.forEach((part, n) => part.quaternion.slerp(lead[i][n], (i - count + join) / join));
    light.update(i / count / 0.07); // the rainbow goes round once
    renderer.render(scene, camera);
    pen.drawImage(renderer.domElement, 0, 0, 1080, 1920);
    tallWords(pen);
    await fetch("/share-video", { method: "POST", body: await sheet.convertToBlob() });
  }
}

async function draw() {
  await drawStills();
  const video = only.includes("share-video");
  if (!video && !SHOTS.some(({ file }) => wanted(file))) return;
  const canvas = document.createElement("canvas");
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(1);
  renderer.setSize(2400, 1260, false);
  const scene = new Scene();
  const light = lightRoom(scene, renderer);
  setLight(null);
  const front = new PointLight("#ffd9b0", 0, 4, 1.4); // his face would be black at night without it
  front.position.set(0.35, 1.7, 2.3);
  scene.add(front);
  const [items, me] = await Promise.all([furnish(scene, { wide: wide(), tall: tall(), laptop: wide(), phone: phone() }), buildMe()]);
  items.sign.stack(false);
  // Not in any of these pictures: film characters that belong to others, and a laptop that is only on the wish list.
  items.figures.visible = items.laptop.visible = false;
  me.me.rotation.y = Math.PI;
  scene.add(me.me);
  if (video) await drawVideo(scene, renderer, light, front, items, me);
  if (video && !SHOTS.some(({ file }) => wanted(file))) return;
  const camera = new PerspectiveCamera(34, 2400 / 1260, 0.02, 30);
  const sheet = new OffscreenCanvas(canvas.width, canvas.height);
  const pen = sheet.getContext("2d")!;
  const keys = items.keyboard.position.clone();

  for (const [i, shot] of SHOTS.entries()) {
    if (!wanted(shot.file)) continue;
    camera.position.set(...shot.from);
    camera.fov = shot.fov;
    camera.lookAt(...shot.to);
    if (shot.words || shot.then || shot.score) camera.setViewOffset(2400, 1260, shot.then || shot.score ? -600 : -520, 0, 2400, 1260);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    me.me.visible = items.chair.visible = Boolean(shot.me);
    items.keyboard.position.copy(keys);
    items.keyboard.rotation.y = 0;
    if (shot.me) {
      const [x, z, turn, act] = shot.me;
      me.me.position.set(x, 0, z);
      me.me.rotation.y = Math.PI + turn;
      items.chair.position.set(x + Math.sin(turn) * 0.05, 0, z + Math.cos(turn) * 0.05);
      items.chair.rotation.y = turn;
      me.me.updateMatrixWorld(true);
      me.act(act);
      if (act === "rest") me.watch(camera.position);
    }
    me.update(i * 10, true);

    items.sign.visible = !shot.bare;
    items.pc.getObjectByName("pet")!.visible = !shot.then; // a lookalike of someone else's mascot, too readable this close
    const looks = shot.looks ?? ["night"];
    for (const [strip, look] of looks.entries()) {
      const dark = look === "night";
      light.night(dark);
      items.window.userData.night(dark);
      items.sign.night(dark);
      front.intensity = dark ? 2.3 : 0;
      scene.background = new Color("#0e151d");
      scene.overrideMaterial = look === "clay" || look === "lines" ? new MeshStandardMaterial({ color: look === "clay" ? "#8d9aa6" : "#0993e5", roughness: 0.8, wireframe: look === "lines" }) : null;
      for (const item of Object.values(items)) item.userData.update?.(3);
      light.update(3);
      await renderer.compileAsync(scene, camera);
      renderer.render(scene, camera);
      const left = (strip / looks.length) * sheet.width;
      pen.drawImage(canvas, left, 0, sheet.width - left, sheet.height, left, 0, sheet.width - left, sheet.height);
      pen.fillStyle = "#ffffff";
      if (strip) pen.fillRect(left - 4, 0, 8, sheet.height);
    }
    if (shot.then) {
      const old = new Image();
      old.src = shot.then;
      await old.decode();
      pen.fillStyle = "#eef2f6";
      pen.fillRect(0, 0, 1200, 1260);
      pen.drawImage(old, 100, 110, 1000, 1000);
      pen.fillStyle = "#ffffff";
      pen.fillRect(1194, 0, 12, 1260);
      await document.fonts.load("800 90px Figtree");
      pen.font = "800 90px Figtree";
      pen.textAlign = "center";
      pen.fillStyle = "#1d1d1f";
      pen.fillText("Then", 600, 1180);
      pen.fillStyle = "#ffffff";
      pen.fillText("Now", 1800, 1180);
      pen.textAlign = "start";
    }
    if (shot.words) {
      await document.fonts.load("800 100px Figtree");
      await document.fonts.load("600 100px Figtree");
      words(pen, sheet.width, sheet.height);
    }
    if (shot.score) {
      await Promise.all([800, 600].map((weight) => document.fonts.load(`${weight} 100px Figtree`)));
      score(pen, sheet.width, sheet.height);
    }
    await fetch(`/${shot.file}`, { method: "POST", body: await sheet.convertToBlob() });
  }
}

draw().then(() => fetch("/finished", { method: "POST" }), (error) => fetch("/failed", { method: "POST", body: String(error?.stack ?? error) }));
