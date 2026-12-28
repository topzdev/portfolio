import type { Kind, Game } from "../packRules";
import { lineAt, TYPE_SECONDS, typeScore, type TypeGame } from "../typeRules";

export const GAMES = ["Pack my bag", "Typing game", "Fast hands"] as const;
export type GameId = (typeof GAMES)[number];
export const isGame = (name: unknown): name is GameId => GAMES.includes(name as GameId);

export type Art = Record<Kind | "bag", HTMLImageElement>;
/** How a game stands now. */
export type Play = { phase: "idle" | "playing" | "done" } & (
  | { app: "Pack my bag"; game: Game; art: Art | null }
  | { app: "Typing game"; game: TypeGame; left: number }
  | { app: "Fast hands"; lit: number; score: number; left: number; best: number }
);

type Pen = CanvasRenderingContext2D;
type Area = { x: number; y: number; width: number; height: number };
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const START = { width: 340, height: 88, y: 0.66 };
const PAD = { size: 142, gap: 14, rows: [[7, 8, 9], [4, 5, 6], [1, 2, 3]] };
const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm,"];

const padAt = (area: Area, row: number, column: number) => {
  const all = PAD.size * 3 + PAD.gap * 2, one = PAD.size + PAD.gap;
  return { x: area.x + (area.width - all) / 2 + column * one, y: area.y + (area.height - all) / 2 + row * one };
};

/** What a click in the window of a game means: a square, or the start of a round. */
export function hitGame(play: Play, area: Area, x: number, y: number): "start" | number | null {
  if (play.phase !== "playing") {
    const across = Math.abs(x - area.x - area.width / 2), down = Math.abs(y - area.y - area.height * START.y);
    return across < START.width / 2 && down < START.height / 2 ? "start" : null;
  }
  if (play.app !== "Fast hands") return null;
  for (const [row, pads] of PAD.rows.entries()) {
    for (const [column, pad] of pads.entries()) {
      const spot = padAt(area, row, column);
      if (x > spot.x && x < spot.x + PAD.size && y > spot.y && y < spot.y + PAD.size) return pad;
    }
  }
  return null;
}

export function paintGame(pen: Pen, play: Play, area: Area) {
  const { x, y, width, height } = area, middle = x + width / 2;
  const box = (color: string, left: number, top: number, wide: number, tall: number, round: number) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(left, top, wide, tall, round);
    pen.fill();
  };
  const word = (text: string, at: number, down: number, size: number, color: string, align: CanvasTextAlign = "center", weight = 800) => {
    pen.textAlign = align;
    pen.font = `${weight} ${size}px ${FONT}`;
    pen.fillStyle = color;
    pen.fillText(text, at, down);
  };
  const stat = (name: string, value: string | number, right: boolean, down = 0) => {
    const [at, align] = right ? [x + width - 40, "right" as const] : [x + 40, "left" as const];
    word(name, at, y + 34 + down, 24, "#ffffffd0", align, 600);
    word(String(value), at, y + 78 + down, 56, "#ffffff", align);
  };
  /** What stands in the window before and after a round. */
  const cover = (rules: string, result: string, more: string) => {
    const done = play.phase === "done";
    word(done ? result : play.app, middle, y + height * 0.25, 72, "#ffffff");
    word(done ? more : rules, middle, y + height * 0.42, 32, "#ffffff", "center", 600);
    box("#ffd600", middle - START.width / 2, y + height * START.y - START.height / 2, START.width, START.height, 22);
    word(done ? "Play again" : "Start", middle, y + height * START.y, 38, "#0b2239");
  };

  pen.save();
  pen.textBaseline = "middle";
  pen.fillStyle = play.app === "Pack my bag" ? "#0a6fae" : play.app === "Typing game" ? "#14161c" : "#2c1f6b";
  pen.fillRect(x, y, width, height);

  if (play.app === "Pack my bag") {
    const { game, art } = play;
    const put = (picture: HTMLImageElement | undefined, across: number, down: number, size: number) => {
      if (!picture) return;
      const scale = size / Math.max(picture.width, picture.height);
      pen.drawImage(picture, x + across * width - (picture.width * scale) / 2, y + down * height - (picture.height * scale) / 2, picture.width * scale, picture.height * scale);
    };
    if (play.phase === "playing") {
      for (const item of game.items) put(art?.[item.kind], item.x, item.y, 112);
      put(art?.bag, game.bag, 0.86, 150);
      stat("Packed", game.score, false);
      stat("Seconds left", Math.ceil(game.left), true);
    } else cover("Catch my things, leave the bugs. Use your mouse, finger or arrow keys.", `You packed ${game.score}`, "Can you do better?");
  } else if (play.app === "Typing game") {
    const { game } = play, score = typeScore(game);
    if (play.phase === "playing") {
      const line = lineAt(game);
      pen.font = "700 56px Consolas, Menlo, monospace";
      pen.textAlign = "left";
      const letter = pen.measureText("m").width, from = middle - (line.length * letter) / 2;
      box("#ffd600", from + game.typed.length * letter, y + 196, letter, 6, 3);
      [...line].forEach((one, i) => {
        const typed = game.typed[i], wrong = typed !== undefined && typed !== one;
        if (wrong) box("#8f2338", from + i * letter, y + 128, letter, 66, 6);
        pen.fillStyle = typed === undefined ? "#a7adba" : wrong ? "#ffffff" : "#5fe3a4";
        pen.fillText(one, from + i * letter, y + 162);
      });
      word(lineAt(game, 1), middle, y + 236, 28, "#858c9b", "center", 600);
      stat("Words a minute", score.words, false);
      stat("Seconds left", play.left, true);
      const next = line[game.typed.length];
      KEYS.forEach((row, i) => [...row].forEach((key, k) => {
        const left = middle - (row.length * 62) / 2 + k * 62 + (i === 2 ? -31 : 0), top = y + 272 + i * 58;
        box(key === next ? "#ffd600" : "#2a2e39", left + 3, top, 56, 52, 9);
        word(key, left + 31, top + 25, 26, key === next ? "#0b2239" : "#d5d9e2", "center", 700);
      }));
      box(next === " " ? "#ffd600" : "#2a2e39", middle - 170, y + 446, 340, 46, 9);
    } else cover(`Type the lines as fast as you can. You have ${TYPE_SECONDS} seconds.`, `${score.words} words a minute`, `${score.right}% of the letters were right.`);
  } else if (play.phase === "playing") {
    PAD.rows.forEach((pads, row) => pads.forEach((pad, column) => {
      const spot = padAt(area, row, column), lit = pad === play.lit;
      box(lit ? "#ffd600" : "#46369a", spot.x, spot.y, PAD.size, PAD.size, 24);
      word(String(pad), spot.x + PAD.size / 2, spot.y + PAD.size / 2, 48, lit ? "#0b2239" : "#d9d2ff");
    }));
    stat("Score", play.score, false);
    stat("Best", play.best, false, 110);
    stat("Seconds left", play.left, true);
  } else cover("Hit the yellow square. Click it, tap it, or use keys 1 to 9.", `You scored ${play.score}`, `Your best is ${play.best}.`);
  pen.restore();
}
