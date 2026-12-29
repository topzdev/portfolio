/** A ring of sparks that "Ask me" goes through on his way to another place (ChatGuy.tsx): the other way to teleport. Drawn in code, and loaded only when it is first needed. */

const LENGTH = 720;
const SPARKS = 90;
const LIFE = 260; // of a spark, in milliseconds
const FAR = 0.62; // how big he is on the other side

const ease = (from: number, to: number, time: number) => {
  const t = Math.min(1, Math.max(0, (time - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** How far the ring is open, and how far he is through it. Both as he goes: coming, it all runs the other way round. */
const ringAt = (time: number) => ease(0, 230, time) * (1 - ease(500, LENGTH - 20, time));
const awayAt = (time: number) => ease(190, 480, time);

const sparks = Array.from({ length: SPARKS }, () => ({ at: Math.random() * Math.PI * 2, phase: Math.random(), speed: 0.5 + Math.random(), out: Math.random(), wide: 0.45 + Math.random() * 0.55 }));

/** Takes the place of `blink` there: he steps back into the ring and is gone, or comes out of it. */
export function portal(button: HTMLElement, actor: HTMLElement, way: "out" | "in"): Animation {
  const [width, height] = [actor.offsetWidth, actor.offsetHeight];
  const [x, y] = [width / 2, height / 2];
  const [rx, ry] = [Math.min(width, height) * 0.5, height * 0.5];
  const clock = (time: number) => (way === "out" ? time : LENGTH - time);

  // At a section he gets smaller toward the line or the side of the screen that cuts him off, so that the cut never shows.
  const place = button.dataset.at;
  const origin = place === "teleport" ? [x, y] : [place === "projects" ? width : x, button.offsetHeight];
  const frames = Array.from({ length: 25 }, (_, i): Keyframe => {
    const time = clock((i / 24) * LENGTH);
    const [away, ring] = [awayAt(time), ringAt(time)];
    const size = 1 - (1 - FAR) * away;
    // Before he is through, he stands in front of the ring and it cuts nothing off.
    const open = away ? ring + (1 - away) * 2 : 3;
    const [cx, cy] = [[x, origin[0]], [y, origin[1]]].map(([middle, from]) => from + (middle - from) / size);
    return { scale: `${size}`, clipPath: `ellipse(${(rx * open) / size}px ${(ry * open) / size}px at ${cx}px ${cy}px)`, transformOrigin: `${origin[0]}px ${origin[1]}px`, opacity: time < LENGTH ? 1 : 0 };
  });
  if (way === "in") frames[24] = { scale: "1", clipPath: "none", transformOrigin: frames[23].transformOrigin, opacity: 1 };
  const move = actor.animate(frames, { duration: LENGTH, fill: "both" });
  button.lastElementChild!.animate([{ opacity: 1 }, { opacity: 0 }], { id: "follow", duration: 170, delay: way === "out" ? 0 : LENGTH - 170, direction: way === "out" ? "normal" : "reverse", easing: "ease-in", fill: "both" });

  // The canvas ends where the page does, or it would make the page bigger.
  const { left, top } = button.getBoundingClientRect();
  const { clientWidth, scrollHeight } = document.documentElement;
  const air = height * 0.16;
  const [startX, startY] = [Math.max(x - rx - air, -left), Math.max(y - ry - air, -top - window.scrollY)].map(Math.ceil);
  const [endX, endY] = [Math.min(x + rx + air, clientWidth - left), Math.min(y + ry + air, scrollHeight - top - window.scrollY)].map(Math.floor);
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1.5, window.devicePixelRatio);
  canvas.ariaHidden = "true";
  canvas.width = Math.max(0, endX - startX) * ratio;
  canvas.height = Math.max(0, endY - startY) * ratio;
  Object.assign(canvas.style, { position: "absolute", left: `${startX}px`, top: `${startY}px`, width: `${canvas.width / ratio}px`, height: `${canvas.height / ratio}px`, maxWidth: "none", pointerEvents: "none" });
  button.prepend(canvas);
  const remove = () => canvas.remove();
  move.finished.then(remove, remove);

  const pen = canvas.getContext("2d");
  const line = Math.max(1.6, height * 0.012);
  const draw = () => {
    if (!pen || !canvas.isConnected) return;
    requestAnimationFrame(draw);
    const now = Number(move.currentTime ?? 0);
    const ring = ringAt(clock(now));
    pen.setTransform(ratio, 0, 0, ratio, (x - startX) * ratio, (y - startY) * ratio);
    pen.clearRect(startX - x, startY - y, canvas.width, canvas.height);
    if (ring < 0.01) return;
    const oval = () => { pen.beginPath(); pen.ellipse(0, 0, rx * ring, ry * ring, 0, 0, Math.PI * 2); };
    pen.lineCap = "round";
    // The other side is a little darker toward the edge.
    pen.save();
    pen.scale(rx * ring, ry * ring);
    const glow = pen.createRadialGradient(0, 0, 0.55, 0, 0, 1);
    glow.addColorStop(0, "rgb(190 70 0 / 0)");
    glow.addColorStop(1, "rgb(214 84 0 / 0.42)");
    pen.fillStyle = glow;
    pen.beginPath();
    pen.arc(0, 0, 1, 0, Math.PI * 2);
    pen.fill();
    pen.restore();
    const round = rx * ring * 0.35;
    for (const [color, wide, dash, spin] of [
      ["rgb(232 88 0 / 0.3)", 5, [], 0], ["#e85f00", 1.9, [], 0], ["#ff7a0a", 3, [round * 0.5, round * 1.1, round * 0.2, round * 0.7], 0.6], ["#ffb02e", 1.2, [round * 1.4, round * 0.3], 0.8], ["#fff0b8", 0.6, [round * 0.9, round * 0.25], 1.1],
    ] as const) {
      pen.strokeStyle = color;
      pen.lineWidth = line * wide;
      pen.setLineDash(dash);
      pen.lineDashOffset = -now * spin * (height / 260);
      oval();
      pen.stroke();
    }
    pen.setLineDash([]);
    for (const { at, phase, speed, out, wide } of sparks) {
      const age = (now / LIFE + phase) % 1;
      const born = ringAt(clock(Math.max(0, now - age * LIFE)));
      const angle = at + Math.floor(now / LIFE + phase) * 2.4 + now * 0.003;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      // Along the ring, a bit outward, and down.
      const spot = (since: number) => {
        const far = since * speed * height * 0.24;
        return [cos * rx * born + (-sin + cos * out * 0.7) * far, sin * ry * born + (cos + sin * out * 0.7) * far + since * since * height * 0.05] as const;
      };
      pen.globalAlpha = (1 - age) * Math.min(1, born * 3);
      pen.lineWidth = line * wide;
      pen.strokeStyle = age < 0.3 ? "#ffb42e" : age < 0.65 ? "#f77f0a" : "#d94f00";
      pen.beginPath();
      pen.moveTo(...spot(Math.max(0, age - 0.42)));
      pen.lineTo(...spot(age));
      pen.stroke();
    }
    pen.globalAlpha = 1;
  };
  draw();
  return move;
}
