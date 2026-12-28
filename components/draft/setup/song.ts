import { Box2, Vector2 } from "three";
import { picture } from "./kit";

/** What plays now, as the 3D screens show it. `next`: the titles that follow. */
export type Song = { title: string; artist: string; cover: string | null; playing: boolean; time: number; duration: number; next: string[] };

/** Where the music window is on the upright monitor: left, top, width and height, as parts of its screen. The laptop stands in front of what is lower, and the icons are left of it. */
export const MUSIC_WINDOW = [104 / 540, 36 / 960, 426 / 540, 564 / 960] as const;
/** The music icon in its wallpaper, from 0 to 1 with 0 at the bottom. */
export const MUSIC_ICON = new Box2(new Vector2(0, 1 - 285 / 960), new Vector2(60 / 540, 1 - 230 / 960));

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** One line, cut off with dots where it gets too long. */
function line(pen: CanvasRenderingContext2D, words: string, x: number, y: number, width: number, size: number, color: string, weight = 500) {
  pen.font = `${weight} ${size}px ${FONT}`;
  pen.fillStyle = color;
  let text = words;
  while (text && pen.measureText(text + (text === words ? "" : "…")).width > width) text = text.slice(0, -1);
  pen.fillText(text === words ? words : `${text.trimEnd()}…`, x, y);
}

function round(pen: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number, color: string) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.roundRect(x, y, w, h, radius);
  pen.fill();
}

function logo(pen: CanvasRenderingContext2D, x: number, y: number, size: number) {
  round(pen, x, y, size, size, size / 2, "#ff0033");
  pen.fillStyle = "#ffffff";
  pen.fill(new Path2D(`M${x + size * 0.39} ${y + size * 0.27}l${size * 0.4} ${size * 0.23}l${size * -0.4} ${size * 0.23}z`));
}

function art(pen: CanvasRenderingContext2D, cover: HTMLImageElement | null, x: number, y: number, size: number) {
  round(pen, x, y, size, size, size * 0.05, "#2b2b2b");
  if (!cover) return;
  pen.save();
  pen.clip();
  const part = Math.min(cover.width, cover.height); // the square in the middle, without the bars at its sides
  pen.drawImage(cover, (cover.width - part) / 2, (cover.height - part) / 2, part, part, x, y, size, size);
  pen.restore();
}

function progress(pen: CanvasRenderingContext2D, song: Song, x: number, y: number, width: number, thick: number) {
  round(pen, x, y, width, thick, thick / 2, "#4d4d4d");
  if (song.duration) round(pen, x, y, Math.max(thick, width * Math.min(1, song.time / song.duration)), thick, thick / 2, "#ffffff");
}

/** Previous, play or pause, and next. The sign in the middle shows what a press would do, as on the page. */
function buttons(pen: CanvasRenderingContext2D, playing: boolean, x: number, y: number, unit: number) {
  round(pen, x - unit * 8, y - unit * 8, unit * 16, unit * 16, unit * 8, "#ffffff");
  for (const way of [-1, 1]) {
    pen.fill(new Path2D(`M${x + way * unit * 18} ${y - unit * 3}l${way * unit * 5} ${unit * 3}l${way * unit * -5} ${unit * 3}z`));
    pen.fillRect(x + way * unit * 23.6 - unit * 0.6, y - unit * 3, unit * 1.2, unit * 6);
  }
  pen.fillStyle = "#030303";
  if (playing) for (const across of [-3, 0.8]) pen.fillRect(x + across * unit, y - unit * 3.2, unit * 2.2, unit * 6.4);
  else pen.fill(new Path2D(`M${x - unit * 2.2} ${y - unit * 3.6}v${unit * 7.2}l${unit * 6} ${unit * -3.6}z`));
}

function backdrop(pen: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const back = pen.createLinearGradient(0, y, 0, y + h);
  back.addColorStop(0, "#3a1c22");
  back.addColorStop(0.45, "#030303");
  pen.fillStyle = back;
  pen.fillRect(x, y, w, h);
}

/* The two players as they are seen from a distance. Up close the page's own one, `MusicApp`, lies over them. */

function onPhone(pen: CanvasRenderingContext2D, song: Song, cover: HTMLImageElement | null) {
  backdrop(pen, 0, 0, 484, 1024);
  logo(pen, 34, 58, 34);
  art(pen, cover, 107, 116, 270);
  pen.textAlign = "left";
  line(pen, song.title, 34, 440, 416, 34, "#ffffff", 700);
  line(pen, song.artist, 34, 474, 416, 24, "#b0b0b0");
  progress(pen, song, 34, 504, 416, 5);
  line(pen, clock(song.time), 34, 538, 100, 20, "#b0b0b0");
  pen.textAlign = "right";
  pen.fillText(clock(song.duration), 450, 538);
  buttons(pen, song.playing, 242, 582, 4.84);
  pen.textAlign = "left";
  round(pen, 0, 648, 484, 400, 24, "#212121");
  line(pen, "My favorites", 34, 692, 416, 24, "#ffffff", 700);
  song.next.forEach((title, i) => {
    round(pen, 34, 721 + i * 68, 48, 48, 5, "#4a4a4a");
    line(pen, title, 100, 753 + i * 68, 350, 24, "#ffffff");
  });
}

function onMonitor(pen: CanvasRenderingContext2D, song: Song, cover: HTMLImageElement | null) {
  const [x, y, w, h] = MUSIC_WINDOW.map((part, i) => part * (i % 2 ? 960 : 540));
  pen.save();
  pen.beginPath();
  pen.roundRect(x, y, w, h, 10);
  pen.clip();
  backdrop(pen, x, y, w, h);
  logo(pen, x + 16, y + 12, 22);
  art(pen, cover, x + 16, y + 48, 160);
  pen.textAlign = "left";
  line(pen, "My favorites", x + 196, y + 64, 210, 16, "#ffffff", 700);
  song.next.forEach((title, i) => {
    round(pen, x + 196, y + 80 + i * 58, 42, 42, 4, "#4a4a4a");
    line(pen, title, x + 250, y + 106 + i * 58, 160, 16, "#ffffff");
  });
  round(pen, x, y + h - 84, w, 84, 0, "#212121");
  progress(pen, song, x, y + h - 84, w, 4);
  buttons(pen, song.playing, x + 80, y + h - 40, 2.5);
  line(pen, song.title, x + 168, y + h - 44, 240, 18, "#ffffff", 700);
  line(pen, song.artist, x + 168, y + h - 22, 240, 14, "#b0b0b0");
  pen.restore();
}

/** Shows the song on the upright monitor, over its wallpaper, and on the phone. */
export function createSongScreens(wallpaper: CanvasImageSource) {
  const monitor = picture(540, 960, (pen, w, h) => pen.drawImage(wallpaper, 0, 0, w, h));
  const phone = picture(484, 1024, () => {});
  const [wall, glass] = [monitor, phone].map((screen) => (screen.image as HTMLCanvasElement).getContext("2d")!);
  let song: Song | null = null;
  let cover: HTMLImageElement | null = null;
  let before = "";

  const draw = () => {
    wall.drawImage(wallpaper, 0, 0, 540, 960);
    if (song) {
      const ready = cover?.complete && cover.naturalWidth ? cover : null;
      onMonitor(wall, song, ready);
      onPhone(glass, song, ready);
      phone.needsUpdate = true;
    }
    monitor.needsUpdate = true;
  };

  return {
    monitor,
    phone,
    get on() { return song !== null; },
    /** Draws only when something changed: at most once a second while a song plays. */
    show(next: Song | null) {
      const key = next ? [next.title, next.artist, next.cover, next.playing, Math.floor(next.time), Math.floor(next.duration), ...next.next].join("|") : "";
      if (key === before) return;
      before = key;
      if (next?.cover !== song?.cover) {
        cover = null;
        if (next?.cover) {
          const image = cover = new Image();
          image.crossOrigin = "anonymous"; // or the browser won't let the 3D use it
          image.onload = () => { if (cover === image) draw(); };
          image.src = next.cover;
        }
      }
      song = next;
      draw();
    },
    dispose: () => { monitor.dispose(); phone.dispose(); },
  };
}
