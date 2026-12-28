import { APPS, STACK, type AppId } from "../deskApps";
import { picture } from "./kit";
import { fact } from "./glyphs";
import { hitGame, isGame, paintGame, type Play } from "./games";
import { icon, taskbar } from "./screens";

/** What is open on the ultrawide: an app, the code he works on, or the question a visitor is typing. */
export type Open = AppId | "code" | "question" | "boot" | null;
export type Hit = AppId | (typeof STACK)[number] | "link" | "close" | { start: true } | { pad: number } | null;

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const [WIDTH, HEIGHT] = [1600, 670];
const WINDOW = { x: 240, y: 34, width: 1120, height: 566, bar: 56 };
/** The inside of the window, below its bar. */
const INSIDE = { x: WINDOW.x, y: WINDOW.y + WINDOW.bar, width: WINDOW.width, height: WINDOW.height - WINDOW.bar };
const ICONS = Object.keys(APPS) as AppId[];
/** Close to the icons on the upright monitor. Those are 32 here, but then nobody could read the names or tap them. */
const SIZE = 44;
/** Where the picture of an app's window is on the screen, as shares of it from the top left: x, y, width, height. */
export const APP_PICTURE = [INSIDE.x / WIDTH, INSIDE.y / HEIGHT, INSIDE.width / WIDTH, INSIDE.height / HEIGHT] as const;
const STEP = { across: 104, down: 75, rows: 8 }; // two columns, clear of the windows
/** The middle of an icon from the left, and its top. */
const place = (i: number) => ({ x: 62 + Math.floor(i / STEP.rows) * STEP.across, y: 16 + (i % STEP.rows) * STEP.down });
const SHORTCUTS = [
  ...ICONS.map((name, i) => ({ name, hit: name as Hit, ...place(i) })),
  ...STACK.map((tool, i) => ({ name: tool.name, hit: tool as Hit, ...place(i), x: WIDTH - 72 })),
];
const CODE = [
  "// today: put my whole desk on the website",
  "const me = await buildMe();",
  "const desk = await furnish(scene);",
  "",
  "me.sit(desk.chair);",
  "me.type(desk.keyboard);",
  "if (coffee.isEmpty()) await me.refill();",
  "",
  "export const mood = \"shipping\";",
].join("\n");

type Pen = CanvasRenderingContext2D;
type Chat = {
  back: string; bar: string; ink: string; bubble: string; field: string; send: [string, string]; font?: string;
  side?: { back: string; names: string[] };
  /** What the visitor asks, what the app answers, and the code it changes. */
  talk: [string, string, string[]?][];
};

/** The pretend apps. The talk is made up. The light colours are deeper than the real ones, because the screen glows. */
const CHATS: Partial<Record<string, Chat>> = {
  "T3 Code": {
    back: "#17171a", bar: "#0e0e10", ink: "#ececf1", bubble: "#2a2a30", field: "#222227", send: ["#3b6cf6", "#ffffff"],
    side: { back: "#0e0e10", names: ["+ New thread", "Desk online", "Fix the mug", "More RGB"] },
    talk: [
      ["Put my desk online.", "Done. I added the desk, the PC and one very important mug.", ["  // desk.ts", "+ add(desk);", "+ add(pc);", "+ add(mug);", "- add(mess);"]],
      ["The mug is empty. Fix it.", "Found the bug: somebody drank it. I added a refill.", ["  // mug.ts", "- mug.empty();", "+ mug.refill();", "+ mug.hot = true;"]],
      ["Add more RGB.", "Added. It is not faster, but it feels faster.", ["  // lights.ts", "- lights = 1;", "+ lights = 100;", "  speed = same;"]],
    ],
  },
  Claude: {
    back: "#dfd6c0", bar: "#c9bd9f", ink: "#16130c", bubble: "#c4b798", field: "#efe9da", send: ["#d97757", "#ffffff"], font: "Georgia, serif",
    talk: [
      ["Make my portfolio look cool.", "Done. I put your whole desk in it. Mind the coffee, it is still hot."],
      ["Can you tidy up the desk?", "I moved three things, and now nobody can find the mouse. Let us call it a creative layout."],
      ["Is it ready to ship?", "Almost. One more tiny change, and then one more after that."],
    ],
  },
  ChatGPT: {
    back: "#ededed", bar: "#c4c4c4", ink: "#050505", bubble: "#b4b4b4", field: "#e2e2e2", send: ["#0d0d0d", "#ffffff"],
    side: { back: "#cbcbcb", names: ["+ New chat", "Say hello", "Coffee rules", "Font advice"] },
    talk: [
      ["Write a hello for my portfolio.", "“Hi, welcome to my desk. Please do not touch the coffee.” Short, warm and a little strict."],
      ["Make it sound more serious.", "“Dear visitor, kindly keep your hands away from the coffee. Best regards, the desk.”"],
      ["Which font says “hire me”?", "One that people can read. Big, clear, and not Comic Sans. Well, maybe on Fridays."],
    ],
  },
  "Grok Bot": {
    back: "#050505", bar: "#16181c", ink: "#f2f2f2", bubble: "#26282c", field: "#16181c", send: ["#ffffff", "#050505"],
    talk: [
      ["Roast my portfolio.", "You built a whole 3D room just to say hello. One line of text was right there. Respect."],
      ["Be nicer, please.", "Fine. The lights are great. They even hide the bugs."],
      ["What should I add next?", "A chair for visitors. They have been standing here for a while."],
    ],
  },
};
/** Where the talk is in a pretend app, between its list and its code. */
const middle = ({ side, talk }: Chat) => ({ from: WINDOW.x + (side ? 210 : 0), to: WINDOW.x + WINDOW.width - (talk[0][2] ? 320 : 0) });
const FIELD = 90;

const WALLPAPERS: ((pen: Pen) => void)[] = [
  // dusk over dunes, like the phone
  (pen) => hills(pen, ["#141a4a", "#5a3f8f", "#d9727a", "#f3b27c"], ["#a9546f", "#6d3a68", "#3a2658", "#171638"], [1180, 400, 60, "#ffe2b0"]),
  // a clear morning
  (pen) => hills(pen, ["#0993e5", "#63bdf2", "#d5effb", "#fff3c9"], ["#7fc4a0", "#3f9a7c", "#1f6f63", "#0b2239"], [1220, 190, 70, "#ffd600"]),
  // night
  (pen) => hills(pen, ["#04060f", "#0b1734", "#16315c", "#2b5280"], ["#17375c", "#102746", "#0a1a32", "#050d1c"], [1200, 150, 44, "#eef3ff"]),
];

function hills(pen: Pen, sky: string[], land: string[], [x, y, radius, color]: [number, number, number, string]) {
  const air = pen.createLinearGradient(0, 0, 0, HEIGHT * 0.75);
  sky.forEach((shade, i) => air.addColorStop(i / (sky.length - 1), shade));
  pen.fillStyle = air;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
  land.forEach((shade, i) => {
    pen.fillStyle = shade;
    pen.beginPath();
    pen.moveTo(0, HEIGHT);
    for (let across = 0; across <= WIDTH; across += 8) pen.lineTo(across, 410 + i * 62 + Math.sin(across / (190 + i * 40) + i * 2.1) * (48 - i * 7));
    pen.lineTo(WIDTH, HEIGHT);
    pen.fill();
  });
}

/** Splits text over lines that fit. */
export function wrap(pen: Pen, text: string, width: number) {
  return text.split("\n").flatMap((row) => {
    const lines = [""];
    for (const word of row.split(" ")) {
      const longer = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (pen.measureText(longer).width > width && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    return lines;
  });
}

/** The live desktop on the ultrawide. It is only drawn again when something on it changes. */
export function createDesktop(ceiling: CanvasImageSource) {
  const texture = picture(WIDTH, HEIGHT, () => {});
  const pen = (texture.image as HTMLCanvasElement).getContext("2d")!;
  let open: Open = "code";
  let typed = CODE.length * 0.6;
  let question = "";
  let paper = 0;
  let turn = 0;
  let said = 0;
  let timer = 0;
  let game: Play | null = null;
  let painted = 0;

  const write = (words: string, x: number, y: number, width: number, size: number, color: string, weight = 500, font = FONT) => {
    pen.font = `${weight} ${size}px ${font}`;
    pen.fillStyle = color;
    wrap(pen, words, width).forEach((line, i) => pen.fillText(line, x, y + (i + 0.5) * size * 1.4));
  };
  const text = (words: string, size: number, color: string, weight?: number, font?: string) =>
    write(words, WINDOW.x + 44, WINDOW.y + WINDOW.bar + 40, WINDOW.width - 88, size, color, weight, font);
  const box = (color: string, x: number, y: number, width: number, height: number, round: number) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, y, width, height, round);
    pen.fill();
  };

  const frame = (title: string, back: string, bar: string, ink: string, app?: string) => {
    const { x, y, width, height } = WINDOW;
    pen.save();
    Object.assign(pen, { shadowColor: "rgba(0,0,0,.5)", shadowBlur: 40, shadowOffsetY: 14 });
    pen.fillStyle = back;
    pen.beginPath();
    pen.roundRect(x, y, width, height, 16);
    pen.fill();
    pen.restore();
    pen.fillStyle = bar;
    pen.beginPath();
    pen.roundRect(x, y, width, WINDOW.bar, [16, 16, 0, 0]);
    pen.fill();
    pen.fillStyle = ink;
    pen.font = `700 26px ${FONT}`;
    pen.fillText(title, x + 28, y + WINDOW.bar / 2);
    if (app) icon(pen, app, x + 40 + pen.measureText(title).width, y + 10, 36);
    pen.strokeStyle = ink;
    pen.lineWidth = 3;
    pen.stroke(new Path2D(`M${x + width - 40} ${y + 20}l16 16m0-16l-16 16`));
  };

  const chatting = (name: string, { back, bar, ink, bubble, field, send, font, side, talk }: Chat, { from, to }: { from: number; to: number }) => {
    const { x, width } = WINDOW;
    const top = WINDOW.y + WINDOW.bar, bottom = WINDOW.y + WINDOW.height;
    const [ask, answer, code] = talk[turn];
    frame(name, back, bar, ink, name);
    pen.save();
    pen.beginPath();
    pen.roundRect(x, top, width, bottom - top, [0, 0, 16, 16]);
    pen.clip();
    if (side) {
      box(side.back, x, top, from - x, bottom - top, 0);
      box(bubble, x + 10, top + 24 + (turn + 1) * 52, from - x - 20, 46, 10);
      side.names.forEach((one, i) => write(one, x + 24, top + 30 + i * 52, 200, 24, ink, 700));
    }
    if (code) {
      box(bar, to, top, x + width - to, bottom - top, 0);
      code.slice(0, said).forEach((line, i) => {
        const color = { "+": "#2f9e62", "-": "#d0495a" }[line[0]];
        if (color) box(`${color}44`, to, top + 24 + i * 44, x + width - to, 44, 0);
        write(line, to + 20, top + 29 + i * 44, 300, 24, ink, 500, "Consolas, Menlo, monospace");
      });
    }
    pen.font = `700 26px ${FONT}`;
    const wide = pen.measureText(ask).width + 44;
    box(bubble, to - 28 - wide, top + 28, wide, 58, 24);
    write(ask, to - 6 - wide, top + 39, wide, 26, ink, 700);
    icon(pen, name, from + 24, top + 118, 48);
    write(answer.split(" ").slice(0, said).join(" "), from + 90, top + 120, to - from - 118, 30, ink, 700, font);

    box(`${ink}40`, from + 22, bottom - FIELD + 6, to - from - 44, 64, 24);
    box(field, from + 24, bottom - FIELD + 8, to - from - 48, 60, 22);
    write(talk[(turn + 1) % talk.length][0], from + 46, bottom - FIELD + 21, to - from, 24, `${ink}b0`, 700);
    box(send[0], to - 78, bottom - FIELD + 15, 46, 46, 23);
    pen.strokeStyle = send[1];
    pen.lineWidth = 4;
    pen.stroke(new Path2D(`M${to - 55} ${bottom - 40}v-24m-9 9l9-9 9 9`));
    pen.restore();
  };

  /** The inside of a window: below its bar, with the round corners. */
  const inside = (paint: (left: number, top: number, right: number, bottom: number) => void) => {
    const [left, top, right, bottom] = [WINDOW.x, WINDOW.y + WINDOW.bar, WINDOW.x + WINDOW.width, WINDOW.y + WINDOW.height];
    pen.save();
    pen.beginPath();
    pen.roundRect(left, top, right - left, bottom - top, [0, 0, 16, 16]);
    pen.clip();
    paint(left, top, right, bottom);
    pen.restore();
  };

  /** The lines typed so far, from the left of the editor and the top of its window. */
  const rowsOfCode = (code: number, top: number) => {
    const rows = `${CODE.slice(0, typed)}|`.split("\n");
    pen.font = "500 22px Consolas, Menlo, monospace";
    const letter = pen.measureText("m").width;
    box("#242424", code, top + 60 + (rows.length - 1) * 36, INSIDE.width - 520, 36, 0);
    rows.forEach((row, i) => {
      const y = top + 78 + i * 36;
      pen.fillStyle = "#5c5c5c";
      pen.fillText(String(i + 1), code + 20, y);
      for (const { 0: word, index } of row.matchAll(/\/\/.*|"[^"]*"?|\w+|[^\w\s]/g)) {
        pen.fillStyle = word.startsWith("//") ? "#7f8c7a" : word[0] === '"' ? "#e394dc"
          : /^(const|await|if|export)$/.test(word) ? "#82d2ce" : row[index + word.length] === "(" ? "#efb080" : "#e4e4e4";
        pen.fillText(word, code + 54 + index * letter, y);
      }
    });
  };

  const coding = () => {
    frame("my-desk", "#1a1a1a", "#141414", "#d8d8d8", "Cursor");
    inside((left, top, right, bottom) => {
      const [code, chat] = [left + 190, right - 330];
      box("#141414", left, top, code - left, bottom - top, 0);
      box("#262626", left + 8, top + 88, code - left - 16, 36, 8);
      ["MY-DESK", "me.ts", "desk.ts", "coffee.ts", "lights.ts", "clawd.ts"].forEach((name, i) =>
        write(name, left + (i ? 48 : 20), top + 12 + i * 39 + (i ? 4 : 0), 160, i ? 20 : 16, i === 2 ? "#ffffff" : "#9a9a9a", 600));
      pen.font = "700 14px Consolas, Menlo, monospace";
      pen.fillStyle = "#4a9fe0";
      for (let i = 1; i < 6; i++) pen.fillText("TS", left + 22, top + 31 + i * 39);

      box("#141414", code, top, chat - code, 44, 0);
      box("#1a1a1a", code, top, 140, 44, 0);
      box("#4a9fe0", code, top, 140, 3, 0);
      write("desk.ts", code + 22, top + 9, 120, 20, "#ffffff", 600);
      write("coffee.ts", code + 162, top + 9, 120, 20, "#8a8a8a", 600);

      rowsOfCode(code, top);

      box("#141414", chat, top, right - chat, bottom - top, 0);
      box("#2c2c2c", chat, top, 1, bottom - top, 0);
      write("Agent", chat + 20, top + 10, 200, 20, "#ffffff", 700);
      box("#262626", chat + 16, top + 50, right - chat - 32, 68, 10);
      write("Put my whole desk on the website, with the coffee.", chat + 30, top + 57, right - chat - 60, 19, "#f0f0f0", 600);
      write("On it. First the desk, then me, then a lot of RGB.", chat + 20, top + 134, right - chat - 40, 19, "#c4c4c4", 500);
      box("#1f1f1f", chat + 16, top + 208, right - chat - 32, 44, 8);
      write("desk.ts", chat + 30, top + 217, 160, 19, "#f0f0f0", 600);
      write("+9", right - 92, top + 217, 60, 19, "#4fc98a", 700);
      write("-1", right - 54, top + 217, 60, 19, "#e8707a", 700);
      write("Next: refill the mug.", chat + 20, top + 268, right - chat - 40, 19, "#c4c4c4", 500);
      box("#3a3a3a", chat + 16, bottom - 96, right - chat - 32, 80, 12);
      box("#1f1f1f", chat + 17, bottom - 95, right - chat - 34, 78, 11);
      write("Plan, build, drink coffee", chat + 32, bottom - 86, 260, 19, "#8a8a8a", 500);
      box("#ececec", right - 56, bottom - 54, 30, 30, 15);
      pen.strokeStyle = "#141414";
      pen.lineWidth = 3;
      pen.stroke(new Path2D(`M${right - 41} ${bottom - 32}v-14m-6 6l6-6 6 6`));
    });
  };

  const sculpting = () => {
    frame("Blender", "#3b3b3b", "#1d1d1d", "#e6e6e6", "Blender");
    inside((left, top, right, bottom) => {
      const side = right - 290, [x, y] = [(left + side) / 2, (top + bottom) / 2 + 24];
      box("#2b2b2b", left, top, right - left, 40, 0);
      ["File", "Edit", "Render", "Window", "Help"].forEach((name, i) => write(name, left + 22 + i * 92, top + 7, 100, 19, "#dcdcdc", 500));
      // the floor, the red line to the side and the green one to the back
      pen.save();
      pen.beginPath();
      pen.rect(left, top + 40, side - left, bottom - top);
      pen.clip();
      const line = (color: string, x1: number, y1: number, x2: number, y2: number, thick: number) => {
        pen.strokeStyle = color;
        pen.lineWidth = thick;
        pen.beginPath();
        pen.moveTo(x1, y1);
        pen.lineTo(x2, y2);
        pen.stroke();
      };
      for (let i = -9; i <= 9; i++) {
        line(i ? "#4d4d4d" : "#a34450", x - 700 + i * 90, y + 30 - 350 - i * 45, x + 700 + i * 90, y + 30 + 350 - i * 45, i ? 1.5 : 3);
        line(i ? "#4d4d4d" : "#6f9a3c", x - 700 + i * 90, y + 30 + 350 + i * 45, x + 700 + i * 90, y + 30 - 350 + i * 45, i ? 1.5 : 3);
      }
      // the donut everyone starts with
      const ring = (color: string, up: number, wide: number, tall: number) => {
        pen.fillStyle = color;
        pen.beginPath();
        pen.ellipse(x, y - up, wide, tall, 0, 0, Math.PI * 2);
        pen.fill();
      };
      ring("#ff9a2e", 0, 206, 134);
      ring("#a8713c", 0, 201, 129);
      ring("#c98e52", 12, 200, 116);
      ring("#e77fb0", 26, 190, 104);
      ring("#f29cc4", 36, 172, 84);
      ring("#a8713c", 34, 62, 28);
      ring("#3f3f3f", 26, 50, 19);
      ["#ffd600", "#5fc9f2", "#ffffff", "#8be07a", "#ff6a5a"].forEach((color, i) => {
        for (let k = 0; k < 6; k++) {
          const turn = (k * 5 + i) * 0.2094 + 0.1, far = 0.62 + ((k * 7 + i * 3) % 5) * 0.07;
          const [sx, sy] = [x + Math.cos(turn) * 176 * far * 1.08, y - 36 + Math.sin(turn) * 86 * far * 1.08];
          line(color, sx, sy, sx + 10 * Math.cos(turn * 3), sy + 6 * Math.sin(turn * 3), 5);
        }
      });
      pen.restore();
      box("#2b2b2b", side, top + 40, right - side, bottom - top, 0);
      box("#4772b3", side + 8, top + 88, right - side - 16, 34, 6);
      ["Scene Collection", "Donut", "Coffee", "Me, in a T-pose", "Camera"].forEach((name, i) =>
        write(name, side + (i ? 44 : 18), top + 52 + i * 39, 240, 19, "#f0f0f0", 600));
      box("#383838", side + 8, top + 262, right - side - 16, bottom - top - 278, 8);
      ["Calories: 0", "Sprinkles: 30", "Render: almost done"].forEach((name, i) => write(name, side + 26, top + 280 + i * 40, 240, 19, "#dcdcdc", 500));
    });
  };

  const playing = (now: Play) => inside(() => paintGame(pen, now, INSIDE));

  // The game's own cover, as 2K gave it out, in place of a drawn icon.
  const cover = new Image();
  cover.onload = () => draw();
  cover.src = "/desk/nba2k27.webp";

  /* The Camera app: the visitor as in a mirror. Without their camera, the room lays what its webcam sees over this. */
  let webcam: HTMLVideoElement | null = null;
  const seeing = () => inside(() => {
    const { x, y, width, height } = INSIDE;
    pen.fillStyle = "#101216";
    pen.fillRect(x, y, width, height);
    if (webcam?.videoWidth) {
      const fill = Math.max(width / webcam.videoWidth, height / webcam.videoHeight);
      const [w, h] = [webcam.videoWidth * fill, webcam.videoHeight * fill];
      pen.translate(x + width / 2, y + height / 2);
      pen.scale(-1, 1);
      pen.drawImage(webcam, -w / 2, -h / 2, w, h);
    }
  });

  const draw = () => {
    pen.textAlign = "left";
    pen.textBaseline = "middle";
    texture.needsUpdate = true;
    if (open === "boot") {
      pen.fillStyle = "#05070b";
      pen.fillRect(0, 0, WIDTH, HEIGHT);
      pen.textAlign = "center";
      pen.fillStyle = "#ffffff";
      pen.font = `800 92px ${FONT}`;
      pen.fillText("TopzDev", WIDTH / 2, HEIGHT / 2 - 30);
      pen.font = `500 32px ${FONT}`;
      pen.fillStyle = "#9fb3c8";
      pen.fillText("Starting up", WIDTH / 2, HEIGHT / 2 + 60);
      return;
    }
    if (paper === 0) pen.drawImage(ceiling, 0, 0, WIDTH, HEIGHT);
    else WALLPAPERS[paper - 1](pen);

    pen.save();
    pen.textAlign = "center";
    SHORTCUTS.forEach(({ name, x, y }) => {
      if (name === "NBA2K27" && cover.naturalWidth) {
        const inset = SIZE / 24; // the same square as the drawn icons
        pen.save();
        pen.beginPath();
        pen.roundRect(x - SIZE / 2 + inset, y + inset, SIZE - inset * 2, SIZE - inset * 2, (SIZE * 5) / 24);
        pen.clip();
        pen.drawImage(cover, x - SIZE / 2 + inset, y + inset, SIZE - inset * 2, SIZE - inset * 2);
        pen.restore();
      } else icon(pen, name, x - SIZE / 2, y, SIZE);
      Object.assign(pen, { shadowColor: "#000", shadowBlur: 7, fillStyle: "#fff", font: `600 17px ${FONT}` });
      for (let k = 0; k < 3; k++) pen.fillText(name, x, y + SIZE + 14);
      pen.shadowBlur = 0;
    });
    pen.restore();
    pen.save();
    taskbar(pen, WIDTH, HEIGHT);
    pen.restore();
    pen.textAlign = "left";
    pen.textBaseline = "middle";

    const chat = open && CHATS[open];
    if (open === "code" || open === "Cursor") {
      coding();
    } else if (open === "Camera") {
      frame(APPS.Camera.title, "#101216", "#2b2d33", "#ffffff", open);
      seeing();
    } else if (open === "Blender") {
      sculpting();
    } else if (open === "question") {
      frame("Ask my AI", "#ffffff", "#0570b5", "#ffffff");
      text(`${question}|`, 52, "#14161c", 600);
    } else if (open && chat) {
      chatting(open, chat, middle(chat));
    } else if (isGame(open)) {
      frame(APPS[open].title, "#0b2239", "#0b2239", "#ffffff", open);
      if (game?.app === open) playing(game);
    } else if (open && open !== "Wallpaper") {
      const { lines, note, title, link } = APPS[open];
      frame(title, "#ffffff", "#0b2239", "#ffffff", open);
      if (open === "My PC") lines.forEach((line, i) => {
        const { path, value } = fact(line)!, y = WINDOW.y + WINDOW.bar + 34 + i * 44;
        pen.save();
        pen.translate(WINDOW.x + 44, y);
        pen.scale(1.4, 1.4);
        Object.assign(pen, { strokeStyle: "#0570b5", lineWidth: 1.8, lineCap: "round", lineJoin: "round" });
        pen.stroke(new Path2D(path));
        pen.restore();
        write(value, WINDOW.x + 94, y - 2, WINDOW.width, 27, "#05080c", 700);
      });
      else text(lines.join("\n"), lines.length > 6 ? 27 : 38, "#05080c", 700);
      if (note) write(note, WINDOW.x + 44, WINDOW.y + WINDOW.height - 160, WINDOW.width - 88, 24, "#4a5563");
      if (!link) return;
      pen.fillStyle = "#ffd600";
      pen.beginPath();
      pen.roundRect(WINDOW.x + WINDOW.width - 344, WINDOW.y + WINDOW.height - 74, 320, 54, 14);
      pen.fill();
      pen.fillStyle = "#0b2239";
      pen.textAlign = "center";
      pen.font = `700 25px ${FONT}`;
      pen.fillText(link.label, WINDOW.x + WINDOW.width - 184, WINDOW.y + WINDOW.height - 46);
    }
  };
  draw();

  /** One more word of the answer, until it is all there or something else opens. */
  const say = () => {
    const chat = open && CHATS[open];
    if (!chat) return;
    said++;
    draw();
    if (said < chat.talk[turn][1].split(" ").length) timer = window.setTimeout(say, 130);
  };

  return {
    texture,
    redraw: draw,
    /** Opening a pretend app that is open already gives its next answer. */
    open: (next: Open) => {
      const chat = next && CHATS[next];
      if (next === open && next !== null && !chat) return;
      turn = chat && next === open ? (turn + 1) % chat.talk.length : 0;
      open = next;
      said = 0;
      clearTimeout(timer);
      if (chat) say();
      else draw();
    },
    /** Shows how a game stands now. Only the inside of its window is drawn again, and what falls about 30 times a second. */
    game: (next: Play | null) => {
      const same = next && game && next.app === game.app && next.phase === game.phase;
      game = next;
      if (!next || next.app !== open) return;
      if (same && next.app === "Pack my bag" && next.phase === "playing" && performance.now() - painted < 28) return;
      painted = performance.now();
      playing(next);
      texture.needsUpdate = true;
    },
    /** From 0 to 1 across the window, for a spot on the screen. */
    across: (u: number) => (u * WIDTH - INSIDE.x) / INSIDE.width,
    ask: (words: string) => { question = words; open = "question"; draw(); },
    webcam: (video: HTMLVideoElement | null) => { webcam = video; if (open === "Camera") draw(); },
    /** The Camera app is what is on the screen. */
    looking: () => open === "Camera",
    /** The next picture from the camera. */
    watch: () => {
      if (open !== "Camera" || !webcam) return;
      seeing();
      texture.needsUpdate = true;
    },
    nextPaper: () => { paper = (paper + 1) % (WALLPAPERS.length + 1); open = null; draw(); },
    /** Types a little more of the code, and starts over at the end. */
    type: () => {
      if (open !== "code" && open !== "Cursor") return;
      typed = typed >= CODE.length + 12 ? 0 : typed + 2;
      // Only the column of code changes (between the files, 190 wide, and the chat, 330 wide), so only that is drawn again.
      // shortcut: the whole canvas is still sent to the graphics card, split the editor into its own texture if typing stutters
      const [code, top] = [INSIDE.x + 190, INSIDE.y];
      pen.save();
      pen.beginPath();
      pen.rect(code, top + 44, INSIDE.width - 520, INSIDE.height - 44);
      pen.clip();
      box("#1a1a1a", code, top + 44, INSIDE.width - 520, INSIDE.height - 44, 0);
      pen.textAlign = "left";
      pen.textBaseline = "middle";
      rowsOfCode(code, top);
      pen.restore();
      texture.needsUpdate = true;
    },
    /** What is at a spot on the screen, both from 0 to 1, with v going up. */
    hit: (u: number, v: number): Hit => {
      const x = u * WIDTH, y = (1 - v) * HEIGHT;
      const { x: left, y: top, width, height, bar } = WINDOW;
      if (open && open !== "Wallpaper" && x > left && x < left + width && y > top && y < top + height) {
        if (y < top + bar) return x > left + width - 70 ? "close" : null;
        if (isGame(open)) {
          const hit = game?.app === open ? hitGame(game, INSIDE, x, y) : null;
          return hit === null ? null : hit === "start" ? { start: true } : { pad: hit };
        }
        const chat = CHATS[open];
        if (chat) {
          const { from, to } = middle(chat);
          return y > top + height - FIELD && x > from && x < to ? (open as AppId) : null; // the same name again is the next answer
        }
        return open in APPS && APPS[open as AppId].link && x > left + width - 344 && y > top + height - 74 ? "link" : null;
      }
      if (game?.app === open && game?.phase === "playing") return null; // a click beside the window would end the round
      return SHORTCUTS.find((one) => Math.abs(x - one.x) < STEP.across / 2 && y > one.y - 10 && y < one.y + STEP.down - 10)?.hit ?? null;
    },
  };
}
