import { Euler, Group, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type Object3D } from "three";
import type { Passage } from "@/lib/data/verses";
import { wrap } from "./desktop";
import { join, picture } from "./kit";

const { clamp, smoothstep } = MathUtils;
const SECONDS = 2.4;
/** Where an open book hangs, from the top of the shelf, and how it leans back to the visitor. */
const READING = new Vector3(0, 0.3, 0.43);
const LEAN = new Quaternion().setFromEuler(new Euler(1.1, 0, 0));
const SERIF = "'Palatino Linotype', Palatino, Georgia, serif";
const [PAGE_WIDE, PAGE_TALL] = [640, 960];

type Pen = CanvasRenderingContext2D;
type Motion = {
  /** How far it is out: 0 is back in its place and 1 is open in front of the visitor. */
  out: number;
  /** The middle of the lower edge of the left page, once it is open. */
  foot: Vector3;
  /** Puts these words on its pages. */
  write: (passage: Passage) => void;
  /** Goes on for `gap` seconds. True when it left its place or came back to it, because then its shadow changes. */
  move: (gap: number, wanted: boolean, jump: boolean) => boolean;
};
export type Book = Group & { userData: Motion };

/** Warm paper, darker towards the fold at `fold` (0 is left, 1 is right). */
function drawPaper(pen: Pen, fold: 0 | 1) {
  pen.fillStyle = "#f6efdf";
  pen.fillRect(0, 0, PAGE_WIDE, PAGE_TALL);
  const shade = pen.createLinearGradient(fold * PAGE_WIDE, 0, fold ? PAGE_WIDE * 0.8 : PAGE_WIDE * 0.2, 0);
  shade.addColorStop(0, "rgba(90,66,36,0.42)");
  shade.addColorStop(1, "rgba(90,66,36,0)");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, PAGE_WIDE, PAGE_TALL);
  pen.textAlign = "center";
}

/** Lines of words in the middle of the page, as large as fits. */
function drawWords(pen: Pen, words: string, size: number, style: string, middle: number, room: number) {
  let lines: string[];
  do {
    pen.font = `${style} ${size}px ${SERIF}`;
    lines = wrap(pen, words, PAGE_WIDE - 130);
    size -= 2;
  } while (lines.length * size * 1.35 > room);
  lines.forEach((line, i) => pen.fillText(line, PAGE_WIDE / 2, middle + (i - (lines.length - 1) / 2) * size * 1.35 + size * 0.35));
}

/**
 * A book that can come out of its place and open. It lies closed with its foot at y=0, its spine on the left and its head to the back.
 * `back` stays, `front` turns over with the cover, and `spine` ends up under the fold. `middle` is the height where the pages part.
 */
export function createBook({ wide, tall, middle, back, front, spine, title }: {
  wide: number; tall: number; middle: number; back: Object3D[]; front: Object3D[]; spine: Object3D; title: string;
}, x: number, z: number, turn: number): Book {
  const hinge = -wide / 2;
  const lid = new Group(), fold = new Group();
  for (const part of [lid, fold]) part.position.set(hinge, middle, 0);
  const cover = join(front), ridge = join([spine]);
  for (const part of [cover, ridge]) part.position.set(-hinge, -middle, 0);
  lid.add(cover);
  fold.add(ridge);

  /* The two pages it opens at. */
  const [paperWide, paperTall] = [wide - 0.008, tall - 0.012];
  const pages = ([0, 1] as const).map((side) => {
    const map = picture(PAGE_WIDE, PAGE_TALL, (pen) => drawPaper(pen, side ? 0 : 1));
    const page = new Mesh(new PlaneGeometry(paperWide, paperTall), new MeshStandardMaterial({ map, color: "#b9b0a0", roughness: 0.95, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.18 }));
    page.rotation.x = -Math.PI / 2;
    page.position.set((side ? 1 : -1) * (paperWide / 2 + 0.0015), 0.0004, 0);
    page.visible = false;
    map.anisotropy = 8;
    return { page, map, pen: (map.image as HTMLCanvasElement).getContext("2d")! };
  });
  const left = new Group(), right = new Group();
  left.rotation.z = Math.PI; // it lies face down until the cover turns over
  left.add(pages[0].page);
  right.position.copy(lid.position);
  right.add(pages[1].page);
  lid.add(left);

  const book = new Group() as Book;
  book.add(join(back), right, lid, fold);
  const [place, turned] = [new Vector3(x, 0, z), new Quaternion().setFromEuler(new Euler(0, turn, 0))];
  const open = READING.clone();
  open.x += wide / 2; // the fold is in the middle then
  book.position.copy(place);
  book.quaternion.copy(turned);

  const motion: Motion = {
    out: 0,
    foot: new Vector3(-wide, middle, tall / 2),
    write: ({ text, source, theme }) => {
      const [first, second] = pages;
      drawPaper(first.pen, 1);
      first.pen.fillStyle = "#6a4710";
      drawWords(first.pen, title, 80, "700", 400, 260);
      first.pen.fillRect(PAGE_WIDE / 2 - 60, 545, 120, 3);
      first.pen.fillStyle = "#3f3019";
      drawWords(first.pen, theme ?? source, 44, "italic 600", 640, 160);
      drawPaper(second.pen, 0);
      second.pen.fillStyle = "#17110b";
      drawWords(second.pen, `“${text}”`, 62, "700", 410, 640);
      second.pen.fillStyle = "#4e340b";
      drawWords(second.pen, source, 42, "italic 600", 835, 110);
      for (const { map } of pages) map.needsUpdate = true;
    },
    move: (gap, wanted, jump) => {
      const before = motion.out, goal = wanted ? 1 : 0;
      motion.out = jump ? goal : before + clamp(goal - before, -gap / SECONDS, gap / SECONDS);
      if (motion.out === before) return false;
      // Up first, so it clears the other book, then to the visitor, and only there it opens.
      const way = smoothstep(motion.out, 0.12, 0.72), turnOver = smoothstep(motion.out, 0.58, 1);
      book.position.lerpVectors(place, open, way);
      book.position.y += smoothstep(motion.out, 0, 0.2) * (1 - way) * 0.05;
      book.quaternion.slerpQuaternions(turned, LEAN, way);
      lid.rotation.z = turnOver * Math.PI;
      fold.rotation.z = lid.rotation.z / 2;
      fold.position.y = middle * (1 - Math.sin(fold.rotation.z));
      for (const { page } of pages) page.visible = turnOver > 0;
      if (before && motion.out) return false;
      book.traverse((part) => { part.castShadow = !motion.out; }); // the shadows in the room stand still
      return true;
    },
  };
  book.userData = motion;
  return book;
}
