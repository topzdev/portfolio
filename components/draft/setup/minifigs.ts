import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, PlaneGeometry, Shape, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector2, Vector3, type Object3D,
} from "three";
import { at, block, join, paint, picture, type Item } from "./kit";

/* The five little brick figures on the PC, built in millimetres and joined in metres. Their prints are drawn in code.
   shortcut: they are film and comic characters, so the owner settles the rights before this goes public; `createFigures` in pctop.ts has five of our own. */

type Point = [number, number, number];
type Pen = CanvasRenderingContext2D;

const colours = {
  black: "#101114", red: "#7d0f17", dark: "#241317", white: "#cdc8bc", green: "#0c5a3a", forest: "#123322", olive: "#4b5320", silver: "#a9adb3", skin: "#e3ad84", wine: "#6e141b", blue: "#1f7d9c", yellow: "#c9b21d",
};
type Colour = keyof typeof colours;
const names = Object.keys(colours) as Colour[];

/* One picture holds all prints and colours: a column for each figure (face, chest, legs) and a strip of plain colours below. */
const [COLUMN, STRIP, HIGH] = [256, 64, 704];
const areas = { face: [0, 190], chest: [190, 220], legs: [410, 230] } as const;
const ACROSS = COLUMN * 5;

const line = (pen: Pen, colour: string, wide: number, ...points: number[][]) => {
  pen.strokeStyle = colour;
  pen.lineWidth = wide;
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.stroke();
};
const fill = (pen: Pen, colour: string, ...points: number[][]) => {
  pen.fillStyle = colour;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.fill();
};
const dot = (pen: Pen, colour: string, x: number, y: number, r: number, ry = r) => {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  pen.fill();
};
/** The same drawing on the left and on the right. */
const both = (pen: Pen, draw: () => void) => {
  draw();
  pen.save();
  pen.translate(COLUMN, 0);
  pen.scale(-1, 1);
  draw();
  pen.restore();
};
const base = (pen: Pen, colour: string, high = 230) => {
  pen.fillStyle = colour;
  pen.fillRect(0, 0, COLUMN, high);
};
const brows = (pen: Pen, colour: string) => both(pen, () => line(pen, colour, 9, [70, 62], [112, 78]));
const eyes = (pen: Pen, y: number) => both(pen, () => {
  dot(pen, "#0b0b0d", 96, y, 9, 11);
  dot(pen, "#fff", 92, y - 4, 3);
});

/** Each is drawn in a space 256 wide: the face 190 high, the chest 220 and the legs 230. */
const prints: Record<keyof typeof areas, (pen: Pen) => void>[] = [
  { // red suit
    face: (pen) => {
      base(pen, colours.skin);
      pen.fillStyle = colours.red;
      pen.fillRect(0, 0, COLUMN, 112);
      both(pen, () => {
        fill(pen, colours.red, [0, 100], [80, 108], [58, 190], [0, 190]);
        fill(pen, "#f3e9e4", [72, 76], [112, 90], [106, 100], [80, 94]);
      });
      line(pen, "#5a2a20", 5, [104, 150], [152, 150]);
    },
    chest: (pen) => {
      base(pen, colours.red);
      both(pen, () => {
        fill(pen, colours.dark, [0, 60], [50, 96], [44, 220], [0, 220]);
        line(pen, "#3a070c", 5, [128, 20], [70, 34], [58, 84], [126, 98]);
        line(pen, "#3a070c", 4, [82, 120], [126, 126]);
        line(pen, "#3a070c", 4, [82, 150], [126, 156]);
        line(pen, "#a3303a", 3, [70, 40], [120, 30]);
      });
      line(pen, "#3a070c", 5, [128, 20], [128, 200]);
      pen.fillStyle = "#1a0c0f";
      pen.fillRect(0, 186, COLUMN, 34);
      dot(pen, "#9b9b9f", 128, 203, 11);
    },
    legs: (pen) => {
      base(pen, colours.dark);
      both(pen, () => {
        fill(pen, colours.red, [20, 40], [110, 40], [100, 110], [34, 110]);
        line(pen, "#59121a", 6, [24, 140], [108, 140]);
        fill(pen, "#121014", [10, 160], [118, 160], [118, 230], [10, 230]);
      });
    },
  },
  { // white wrappings
    face: (pen) => {
      base(pen, "#cfc9bd");
      for (let y = 20; y < 190; y += 22) line(pen, "#5e5a54", 4, [40, y + 14], [128, y], [216, y + 12]);
      both(pen, () => {
        fill(pen, "#25262c", [64, 66], [116, 82], [112, 106], [72, 100]);
        fill(pen, "#fff", [76, 80], [108, 90], [104, 98], [82, 95]);
      });
    },
    chest: (pen) => {
      base(pen, colours.white);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        line(pen, "#3b3833", 3, [128 + Math.cos(a) * 28, 66 + Math.sin(a) * 28], [128 + Math.cos(a) * 60, 66 + Math.sin(a) * 52]);
      }
      dot(pen, "#17181b", 128, 66, 23);
      both(pen, () => {
        line(pen, "#8b8374", 4, [20, 20], [60, 120], [128, 134]);
        line(pen, "#8b8374", 3, [40, 150], [128, 160]);
      });
      line(pen, "#a58433", 13, [0, 186], [128, 196], [256, 186]);
      dot(pen, "#c9a648", 128, 194, 13);
    },
    legs: (pen) => {
      base(pen, colours.white);
      both(pen, () => {
        for (let y = 30; y < 220; y += 26) line(pen, "#59544b", 3.5, [14, y + (y % 4) * 4], [66, y + 14], [120, y]);
        line(pen, "#a58433", 5, [16, 96], [118, 104]);
      });
    },
  },
  { // green and gold
    face: (pen) => {
      base(pen, colours.skin);
      brows(pen, "#241a16");
      eyes(pen, 92);
      fill(pen, "#fff", [92, 128], [164, 122], [150, 146], [108, 146]);
      line(pen, "#5b2a22", 4, [92, 128], [164, 122], [150, 146], [108, 146], [92, 128]);
    },
    chest: (pen) => {
      base(pen, colours.green);
      fill(pen, "#0b1b16", [84, 0], [172, 0], [150, 200], [106, 200]);
      both(pen, () => {
        for (let i = 0; i < 4; i++) line(pen, "#a8752a", 6, [38 + i * 12, 44], [48 + i * 11, 84]);
        fill(pen, "#c39b36", [84, 90], [98, 90], [126, 140], [126, 162]);
        fill(pen, "#c39b36", [92, 146], [100, 144], [126, 180], [126, 196]);
        line(pen, "#07402a", 5, [30, 110], [92, 206]);
      });
    },
    legs: (pen) => {
      base(pen, "#0b3a2a");
      both(pen, () => {
        line(pen, "#a8752a", 8, [30, 60], [64, 84], [100, 60]);
        line(pen, "#a8752a", 7, [64, 84], [64, 122], [38, 140]);
        fill(pen, "#07251b", [10, 164], [118, 164], [118, 230], [10, 230]);
      });
    },
  },
  { // red and gold armour
    face: (pen) => {
      base(pen, "#e0b48f");
      brows(pen, "#1c1412");
      eyes(pen, 94);
      line(pen, "#1c1412", 8, [98, 134], [128, 126], [158, 134]);
      fill(pen, "#1c1412", [114, 150], [142, 150], [136, 176], [120, 176]);
    },
    chest: (pen) => {
      base(pen, colours.wine);
      both(pen, () => {
        line(pen, "#2d0709", 5, [30, 30], [70, 96], [128, 106]);
        for (let y = 124; y < 200; y += 18) line(pen, "#3f0a0e", 4, [84, y], [128, y + 6]);
        fill(pen, "#b0a22a", [26, 110], [56, 130], [64, 176], [44, 176]);
        fill(pen, "#9b9ea3", [10, 80], [40, 90], [34, 106], [10, 98]);
      });
      fill(pen, "#d6f4ff", [100, 44], [156, 44], [128, 92]);
      fill(pen, "#3c97c4", [111, 51], [145, 51], [128, 80]);
    },
    legs: (pen) => {
      base(pen, colours.wine);
      both(pen, () => {
        fill(pen, colours.yellow, [18, 30], [112, 30], [104, 118], [64, 132], [26, 118]);
        line(pen, "#5d4c0d", 5, [30, 70], [64, 88], [100, 70]);
        line(pen, "#2d0709", 5, [18, 160], [112, 160]);
        line(pen, "#2d0709", 4, [40, 160], [40, 226]);
      });
    },
  },
  { // metal mask and green cloak
    face: (pen) => {
      base(pen, "#a9adb3");
      both(pen, () => {
        fill(pen, "#17181b", [64, 72], [116, 90], [108, 106], [74, 98]);
        dot(pen, "#e8e2c8", 95, 93, 5);
        line(pen, "#4d5157", 6, [54, 50], [120, 74], [118, 118]);
        line(pen, "#4d5157", 5, [60, 116], [92, 150], [88, 186]);
      });
      fill(pen, "#1d1f23", [100, 140], [156, 140], [146, 156], [110, 156]);
      for (const x of [114, 128, 142]) line(pen, "#a9adb3", 4, [x, 138], [x, 158]);
    },
    chest: (pen) => {
      base(pen, colours.forest);
      both(pen, () => {
        line(pen, "#0a1c13", 6, [40, 20], [70, 190]);
        line(pen, "#2c5a3d", 4, [84, 60], [92, 180]);
      });
      line(pen, "#5a4526", 20, [0, 192], [256, 192]);
      dot(pen, "#c9a648", 128, 192, 14);
    },
    legs: (pen) => {
      base(pen, "#a4a8ae");
      fill(pen, colours.forest, [0, 0], [256, 0], [256, 74], [200, 88], [128, 70], [56, 88], [0, 74]);
      both(pen, () => {
        line(pen, "#51555b", 5, [18, 120], [64, 140], [112, 120]);
        line(pen, "#51555b", 5, [18, 160], [64, 180], [112, 160]);
        line(pen, "#51555b", 4, [64, 140], [64, 226]);
      });
    },
  },
];

function plastics() {
  const map = picture(ACROSS, HIGH, (pen) => {
    prints.forEach((print, i) => (Object.keys(areas) as (keyof typeof areas)[]).forEach((part) => {
      const [top, high] = areas[part];
      pen.save();
      pen.beginPath();
      pen.rect(i * COLUMN, top, COLUMN, high);
      pen.clip();
      pen.translate(i * COLUMN, top);
      print[part](pen);
      pen.restore();
    }));
    names.forEach((name, i) => {
      pen.fillStyle = colours[name];
      pen.fillRect(i * STRIP, HIGH - STRIP, STRIP, STRIP);
    });
  });
  return {
    plain: paint("#ffffff", 0.24, 0, { map, side: DoubleSide }),
    gold: paint("#d9a53a", 0.2, 0.95, { side: DoubleSide }),
    steel: paint("#c3c7cc", 0.25, 0.9),
    clear: paint("#12c46a", 0.12, 0, { transparent: true, opacity: 0.72, emissive: "#0a7a3e", emissiveIntensity: 0.35 }),
  };
}
type Plastics = ReturnType<typeof plastics>;

/** A round bar along a curve that gets thinner to its end. */
function taper(points: Point[], from: number, to: number, steps = 14, sides = 8) {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const shape = new TubeGeometry(path, steps, 1, sides);
  const { position } = shape.attributes;
  const [centre, corner] = [new Vector3(), new Vector3()];
  for (let i = 0; i < position.count; i++) {
    const along = Math.floor(i / (sides + 1)) / steps;
    path.getPointAt(along, centre);
    corner.fromBufferAttribute(position, i).sub(centre).multiplyScalar(from + (to - from) * along).add(centre);
    position.setXYZ(i, corner.x, corner.y, corner.z);
  }
  return shape;
}

/** A hood or helmet: a round shell, open at the front by `gap` to each side. `long` makes it higher and `drop` is how far it comes down. */
const shell = (r: number, gap: number, long: number, drop = 0.7) => new SphereGeometry(r, 26, 14, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, 0, Math.PI * drop).scale(1, long, 1);
/** The thick front edge of a shell. */
const rim = (r: number, gap: number, long: number, side: number, drop = 0.7) =>
  taper(Array.from({ length: 9 }, (_, i): Point => {
    const down = (i / 8) * Math.PI * drop;
    return [side * Math.sin(gap) * Math.sin(down) * r, Math.cos(down) * r * long, Math.cos(gap) * Math.sin(down) * r];
  }), 0.55, 0.55);

function cape(wide: number, high: number) {
  const shape = new PlaneGeometry(1, 1, 14, 8);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i) * 2, 0.5 - position.getY(i)]; // x runs from -1 to 1 and y down from 0
    const half = 6.2 + (wide / 2 - 6.2) * Math.min(1, y * 1.5);
    position.setXYZ(i, x * half, -y * high, -4.5 - y * 3 + x * x * (1.5 + y * 2.5) + Math.sin(x * 7) * y * 0.6);
  }
  shape.computeVertexNormals();
  return shape;
}

function figure(index: number, { plain, gold, steel, clear }: Plastics) {
  const whole = new Group();
  const tint = (shape: BufferGeometry, colour: Colour) => {
    const [u, v] = [((names.indexOf(colour) + 0.5) * STRIP) / ACROSS, STRIP / 2 / HIGH];
    shape.setAttribute("uv", new Float32BufferAttribute(Array.from({ length: shape.attributes.position.count }, () => [u, v]).flat(), 2));
    return new Mesh(shape, plain);
  };
  const add = <T extends Object3D>(part: T, x = 0, y = 0, z = 0, turnX = 0, turnY = 0, turnZ = 0, to: Object3D = whole) => {
    to.add(at(part, x, y, z, turnX, turnY, turnZ));
    return part;
  };
  const brick = (w: number, h: number, d: number, colour: Colour, round = 0.3) => tint(block(w, h, d, plain, round, 1).geometry, colour);
  const rod = (r: number, h: number, colour: Colour, sides = 16) => tint(new CylinderGeometry(r, r, h, sides), colour);
  /** A thin sheet with one of the prints. Its own picture corners run from 0 to 1. */
  const printed = (shape: BufferGeometry, part: keyof typeof areas) => {
    const { uv } = shape.attributes;
    const [top, high] = areas[part];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (index + 0.004 + uv.getX(i) * 0.992) / 5, 1 - (top + 1 + (1 - uv.getY(i)) * (high - 2)) / HIGH);
    return new Mesh(shape, plain);
  };
  const [body, legs, arms, hands] = ([["red", "dark", "red", "black"], ["white", "white", "white", "white"], ["green", "forest", "green", "skin"], ["wine", "wine", "wine", "wine"], ["forest", "silver", "forest", "silver"]] as Colour[][])[index];

  // the black stand, with studs next to the feet
  add(brick(26, 3.2, 22, "black"), 0, 1.6);
  for (const x of [-9.5, 9.5]) for (const z of [-6.5, 6.5]) add(rod(2.4, 1.6, "black"), x, 3.9, z);

  // legs, hips and chest: 0 is the sole
  const man = add(new Group(), 0, 3.2, 0);
  for (const x of [-4, 4]) {
    add(brick(7.7, 11.6, 7.4, legs), x, 6, 0, 0, 0, 0, man);
    add(brick(7.7, 3.2, 9.6, legs), x, 1.6, 1, 0, 0, 0, man);
  }
  add(brick(15.6, 3.6, 7.2, legs), 0, 12.6, 0, 0, 0, 0, man);
  add(printed(new PlaneGeometry(15.2, 11), "legs"), 0, 8.9, 3.76, 0, 0, 0, man);
  const outline = new Shape([[-7.9, 0], [7.9, 0], [6, 12.6], [-6, 12.6]].map(([x, y]) => new Vector2(x, y)));
  add(tint(new ExtrudeGeometry(outline, { depth: 7, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 1 }), body), 0, 14.5, -3.5, 0, 0, 0, man);
  const chest = new PlaneGeometry(15.6, 12.4, 1, 8);
  const sheet = chest.attributes.position;
  for (let i = 0; i < sheet.count; i++) sheet.setX(i, sheet.getX(i) * (0.88 - (sheet.getY(i) / 6.2) * 0.12)); // narrower at the top
  add(printed(chest, "chest"), 0, 20.8, 3.8, 0, 0, 0, man);

  // head, with 0 at its middle
  const head = add(new Group(), 0, 32.4, 0, 0, 0, 0, man);
  add(rod(3.2, 2, body), 0, -5, 0, 0, 0, 0, head);
  add(tint(new LatheGeometry([[0, -4.6], [4, -4.6], [4.9, -3.6], [4.9, 3.4], [4, 4.6], [0, 4.6]].map(([x, y]) => new Vector2(x, y)), 28), (["red", "white", "skin", "skin", "silver"] as const)[index]), 0, 0, 0, 0, 0, 0, head);
  add(printed(new CylinderGeometry(4.98, 4.98, 7.2, 20, 1, true, -1.25, 2.5), "face"), 0, -0.2, 0, 0, 0, 0, head);

  /** An arm that hangs at the shoulder and swings forward. Returns the place in its hand, which stays upright. */
  const arm = (side: 1 | -1, swing: number, out = 0.12) => {
    const shoulder = add(new Group(), side * 6.6, 24.6, 0, -swing, 0, side * out, man);
    add(tint(new SphereGeometry(2.7, 14, 10), arms), 0, 0, 0, 0, 0, 0, shoulder);
    add(tint(taper([[0, 0, 0], [side * 1.6, -3, 0], [side * 1.9, -5.4, 1.2], [side * 1.9, -7.4, 3.6]], 2.7, 2.1, 12, 12), arms), 0, 0, 0, 0, 0, 0, shoulder);
    add(rod(1.3, 2, hands), side * 1.9, -8, 4.3, -0.85, 0, 0, shoulder);
    const hold = add(new Group(), side * 1.9, -9.4, 5.9, swing, 0, -side * out, shoulder);
    add(tint(new TorusGeometry(1.95, 0.75, 6, 16, 5).scale(1, 1, 2), hands), 0, 0, 0, Math.PI / 2, 0, -0.95, hold);
    return hold;
  };

  if (index === 0) {
    // a cowl with two small horns, and a baton in each hand
    add(tint(shell(5.8, 1.02, 1.02, 0.66), "red"), 0, 0.4, 0, 0, 0, 0, head);
    for (const side of [-1, 1] as const) {
      add(tint(taper([[side * 2.4, 5, 2.6], [side * 2.9, 6.6, 3.2], [side * 2.7, 8, 3.8]], 1, 0.15, 6), "red"), 0, 0, 0, 0, 0, 0, head);
      const hold = arm(side, 0.75);
      const stick = add(new Group(), 0, 1, 0, 0.35, 0, side * -0.18, hold);
      add(rod(1.05, 9, "red"), 0, 0, 0, 0, 0, 0, stick);
      for (const y of [-6, 6]) add(new Mesh(new CylinderGeometry(1.05, 1.05, 3.4, 16), steel), 0, y, 0, 0, 0, 0, stick);
    }
  } else if (index === 1) {
    // a pointed hood, a cape and two crescent blades
    add(tint(shell(6.4, 0.86, 1.18), "white"), 0, 0.1, -0.5, -0.06, 0, 0, head);
    for (const side of [-1, 1] as const) {
      add(tint(rim(6.4, 0.86, 1.18, side), "white"), 0, 0.1, -0.5, -0.06, 0, 0, head);
      const hold = arm(side, 0.45);
      for (const way of [-1, 1]) add(new Mesh(taper([[0, 0, 0], [0.6, way * 2.6, 0], [-0.8, way * 4.8, 0], [-3.4, way * 6.4, 0]], 1.3, 0.12), gold), 0, 0, 1.2, 0, side * 0.5 + Math.PI / 2, 0, hold);
    }
    add(tint(cape(22, 25), "white"), 0, 27, 0, 0, 0, 0, man);
  } else if (index === 2) {
    // a gold helmet with long horns, a collar, a cape and a tall sceptre
    add(new Mesh(shell(5.75, 0.95, 1.04, 0.72), gold), 0, 0.3, 0, 0, 0, 0, head);
    add(new Mesh(new CylinderGeometry(5.5, 5.4, 1.9, 24, 1, true, -1.2, 2.4), gold), 0, 3.1, 0, 0, 0, 0, head);
    for (const side of [-1, 1] as const) {
      add(new Mesh(new CylinderGeometry(5.3, 5.3, 6.4, 6, 1, true, side > 0 ? 0.72 : -1.12, 0.4), gold), 0, -0.6, 0, 0, 0, 0, head);
      add(new Mesh(taper([[side * 2, 3.6, 4.6], [side * 4.2, 6.6, 5], [side * 6.4, 10.5, 3.6], [side * 7, 14.4, 1.2], [side * 5.8, 17, -0.6]], 1.7, 0.6, 20, 10), gold), 0, 0, 0, 0, 0, 0, head);
    }
    add(tint(new TorusGeometry(5.6, 1.7, 8, 24).scale(1.12, 0.82, 0.9), "green"), 0, 27, 0, Math.PI / 2, 0, 0, man);
    add(tint(cape(19, 24), "green"), 0, 27, 0, 0, 0, 0, man);
    const staff = add(new Group(), 0, 0, 0, 0, 0, 0, arm(-1, 0.5));
    add(new Mesh(new CylinderGeometry(0.85, 0.85, 34, 12), gold), 0, 2, 0, 0, 0, 0, staff);
    add(new Mesh(new CylinderGeometry(0.1, 1.5, 9, 4).scale(1, 1, 0.45), gold), 0, 27, 0, 0, 0, 0, staff);
    for (const y of [16, 18.4, 20.8]) add(new Mesh(new SphereGeometry(1.5, 10, 8).scale(1, 0.75, 0.7), gold), 0, y, 0, 0, 0, 0, staff);
    add(new Mesh(new CylinderGeometry(1.5, 0.8, 3, 4).scale(1, 1, 0.45), gold), 0, 21.2, 0, 0, 0, 0, staff);
    arm(1, 0.35);
  } else if (index === 3) {
    // a helmet with its face plate up, shoulder plates and a blue disc next to it
    add(tint(shell(5.9, 0.9, 1.04, 0.74), "wine"), 0, 0.3, 0, 0, 0, 0, head);
    const plate = add(new Group(), 0, 5.4, 0.4, -1.15, 0, 0, head);
    add(tint(new CylinderGeometry(5.9, 5.6, 6.4, 18, 1, true, -1, 2), "yellow"), 0, 4.2, -4.6, 0, 0, 0, plate);
    add(tint(new CylinderGeometry(6, 6, 2.2, 18, 1, true, -1.02, 2.04), "wine"), 0, 8.2, -4.6, 0, 0, 0, plate);
    add(tint(new CylinderGeometry(6.05, 5.8, 6, 6, 1, true, -0.28, 0.56), "wine"), 0, 4.4, -4.6, 0, 0, 0, plate);
    for (const side of [-1, 1] as const) {
      add(tint(new CylinderGeometry(1.7, 1.7, 0.9, 16), "wine"), side * 5.9, 0, 0, 0, 0, Math.PI / 2, head);
      arm(side, 0.4);
      add(tint(new SphereGeometry(3.3, 14, 8, 0, Math.PI * 2, 0, 1.3), "wine"), side * 7.1, 24.8, 0, 0, 0, -side * 0.5, man);
    }
    const disc = add(new Group(), 17, 11, 4, 0, -0.3, 0);
    add(tint(new CylinderGeometry(6.4, 6.4, 1.8, 36), "blue"), 0, 0, 0, Math.PI / 2, 0, 0, disc);
    add(new Mesh(new TorusGeometry(6.2, 0.5, 8, 36), steel), 0, 0, 0.9, 0, 0, 0, disc);
    add(new Mesh(new TorusGeometry(2.6, 0.35, 8, 24), steel), 0, 0, 1, 0, 0, 0, disc);
    add(tint(new SphereGeometry(1.4, 12, 8), "white"), 0, 0, 0.8, 0, 0, 0, disc);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      add(new Mesh(new CylinderGeometry(0.6, 0.6, 0.5, 8), gold), Math.cos(a) * 4.4, Math.sin(a) * 4.4, 0.95, Math.PI / 2, 0, 0, disc);
    }
    add(rod(1.5, 4.4, "blue"), 17, 2.6, 4);
    add(rod(3.2, 0.9, "blue"), 17, 0.45, 4);
  } else {
    // a hood and a cloak, a gold chain, and green fire from one hand
    add(tint(shell(6.5, 0.9, 1.16), "olive"), 0, 0.1, -0.5, -0.06, 0, 0, head);
    for (const side of [-1, 1] as const) add(tint(rim(6.5, 0.9, 1.16, side), "olive"), 0, 0.1, -0.5, -0.06, 0, 0, head);
    add(tint(cape(27, 28), "olive"), 0, 27.2, 0, 0, 0, 0, man);
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10 - 0.5) * 2;
      add(new Mesh(new SphereGeometry(0.75, 8, 6), gold), a * 5, 24 + a * a * 2.6, 4.5, 0, 0, 0, man);
    }
    arm(1, 1.5, 0.3);
    const fire = arm(-1, 1.1, 0.25);
    add(new Mesh(new SphereGeometry(2.6, 12, 8), clear), 0, 0, 1, 0, 0, 0, fire);
    const flames: Point[] = [[-3, 15, 1], [-9, 9, 2], [-14, 3, 3], [-9, -5, 3], [2, 9, 3], [-3, -8, 2], [5, 2, 5], [4, -6, 4]];
    flames.forEach(([x, y, z], i) => {
      const bend = i % 2 ? 2 : -2;
      add(new Mesh(taper([[0, 0, 1], [x * 0.35 + bend, y * 0.4, z * 0.5 + 1], [x * 0.7 - bend, y * 0.7, z], [x, y, z]], 1.9, 0.15, 12, 7), clear), 0, 0, 0, 0, 0, 0, fire);
    });
  }
  whole.scale.setScalar(0.001);
  return whole;
}

/** The five together, in one straight row that fits between the straps on the PC, all facing the same way. */
export function createMinifigs(): Item {
  const plastic = plastics();
  const each = [-0.096, -0.05, -0.004, 0.042, 0.096].map((x, index) => at(join([figure(index, plastic)]), x, 0, 0)); // the last one's fire needs more room
  const all = new Group().add(...each);
  all.userData.each = each; // one by one, in this order
  return all;
}
