/** "ישראל ישראלי": a dark hall whose seats light up under the visitor's hand, like phones held up in a crowd. */
import { cinema } from "./demo-film";

export function start() {
  const live = cinema();
  const hall = document.querySelector<HTMLElement>("[data-hall]")!;
  const canvas = hall.querySelector("canvas")!;
  const c = canvas.getContext("2d")!;
  const title = hall.querySelector<HTMLElement>("[data-hall-title]")!, say = hall.querySelector<HTMLElement>("[data-hall-say]")!;
  const all = hall.querySelector<HTMLButtonElement>("[data-hall-all]")!;
  let seats: { x: number; y: number; r: number; on: number; to: number; at: number }[] = [];
  let raf = 0, full = false, W = 0, H = 0;

  const halo = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  const glow = () => {
    const h = halo.getContext("2d")!, g = h.createRadialGradient(32, 32, 1, 32, 32, 32), gel = getComputedStyle(document.querySelector(".page")!).getPropertyValue("--gel").trim() || "#ffffff";
    g.addColorStop(0, `${gel}aa`); g.addColorStop(0.25, `${gel}3c`); g.addColorStop(1, `${gel}00`);
    h.clearRect(0, 0, 64, 64); h.fillStyle = g; h.fillRect(0, 0, 64, 64);
  };
  const seat = () => {
    const was = seats.map((s) => s.to), d = Math.min(devicePixelRatio || 1, 2);
    [W, H] = [hall.clientWidth, hall.clientHeight];
    Object.assign(canvas, { width: W * d, height: H * d });
    c.setTransform(d, 0, 0, d, 0, 0);
    let n = 23;
    const r = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    seats = [];
    // rows grow towards the stage, where the visitor stands
    for (let row = 0; row < 13; row++) {
      const k = row / 12, top = W < 700 ? 0.46 : 0.3, y = H * (top + (0.98 - top) * k ** 1.45), gap = (W < 700 ? 20 : 30) + k * (W < 700 ? 34 : 66);
      for (let x = r() * gap - gap; x < W + gap; x += gap) {
        if (r() < 0.16) continue;
        const i = seats.length;
        seats.push({ x: x + (r() - 0.5) * gap * 0.5, y: y + (r() - 0.5) * 16, r: 1.4 + k * 2.6, on: was[i] ?? 0, to: was[i] ?? 0, at: 0 });
      }
    }
  };
  const draw = (now: number) => {
    raf = 0;
    c.clearRect(0, 0, W, H);
    const gel = getComputedStyle(hall).getPropertyValue("--gel").trim() || "#fff";
    let moving = false;
    for (const s of seats) {
      if (s.to && now < s.at) moving = true;
      else if (Math.abs(s.to - s.on) > 0.01) { s.on += (s.to - s.on) * 0.14; moving = true; }
      c.globalAlpha = 0.16;
      c.fillStyle = gel;
      c.beginPath(); c.arc(s.x, s.y + s.r * 2.4, s.r * 2.2, Math.PI, 0); c.fill();
      if (s.on < 0.02) continue;
      c.globalAlpha = s.on * 0.75;
      c.drawImage(halo, s.x - s.r * 7, s.y - s.r * 7, s.r * 14, s.r * 14);
      c.globalAlpha = s.on;
      c.fillStyle = "#fff";
      c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (moving) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const fill = (x = W / 2, y = H) => {
    if (full) return;
    full = true;
    const now = performance.now();
    for (const s of seats) if (!s.to) { s.to = 1; s.at = live ? now + Math.hypot(s.x - x, s.y - y) * 0.9 : 0; }
    title.textContent = "האולם שלך";
    say.textContent = "ככה זה מרגיש מהבמה.";
    all.hidden = true;
    kick();
  };
  glow();
  seat();
  if (!live) { for (const s of seats) s.on = s.to = 1; draw(0); say.hidden = true; title.textContent = "ככה זה נראה מהבמה"; return; }
  all.hidden = false;
  all.addEventListener("click", () => fill());
  hall.addEventListener("pointermove", (e) => {
    if (full) return;
    const b = hall.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let lit = 0;
    for (const s of seats) { if (!s.to && Math.hypot(s.x - x, s.y - y) < 74) s.to = 1; lit += s.to; }
    if (lit > seats.length * 0.42) fill(x, y);
    kick();
  });
  let w = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; seat(); if (full) seats.forEach((s) => (s.to = 1)); kick(); } });
  addEventListener("click", () => setTimeout(() => { glow(); kick(); }, 60)); // the colour bar may have changed the palette
  kick();
}
