/**
 * Draws the client's future site on a 2D canvas from his own answers. One drawing, used three ways: the laptop
 * and phone screens of the 3D table, and the flat picture for browsers without WebGL.
 * Nothing here is invented: a line appears only after the client gave the words for it.
 */
export interface Look {
  name: string;
  headline: string;
  what: string;
  reach: "" | "visit" | "area" | "national" | "both";
  place: string;
  goal: string;
  special: string;
  reviews: boolean;
  domain: string;
  /** "" = no style chosen yet: white paper. */
  style: string;
  /** wire: outline only. sketch: no colour yet. full: the finished site. */
  mode: "wire" | "sketch" | "full";
}

interface Skin { bg: string; ink: string; accent: string; on: string; band: string; bandInk: string; photo: string; font: string; weight: number; split: boolean }
export const SKINS: Record<string, Skin> = {
  "": { bg: "#ffffff", ink: "#222120", accent: "#3f4a28", on: "#ffffff", band: "#e4e3de", bandInk: "#222120", photo: "", font: "Heebo Site", weight: 900, split: true },
  tiles: { bg: "#1c2a32", ink: "#edefec", accent: "#c4965a", on: "#1b1208", band: "#d3dad8", bandInk: "#1c2a32", photo: "film-tiles", font: "D Frank", weight: 800, split: false },
  renovation: { bg: "#f1f2ee", ink: "#1f2523", accent: "#a8452c", on: "#ffffff", band: "#2f5a4c", bandInk: "#ffffff", photo: "film-renovation", font: "D Assistant", weight: 800, split: false },
  contractor: { bg: "#1d1a17", ink: "#f0ebe2", accent: "#f4c400", on: "#1b1812", band: "#34291d", bandInk: "#f0ebe2", photo: "film-contractor", font: "Heebo Site", weight: 900, split: false },
  clinic: { bg: "#f1e6d6", ink: "#2a3a30", accent: "#46604f", on: "#fffaf1", band: "#38513f", bandInk: "#f6ecdc", photo: "film-clinic", font: "D Assistant", weight: 600, split: false },
  advisor: { bg: "#0f3032", ink: "#f2e7d3", accent: "#f2e7d3", on: "#1c2524", band: "#6b4427", bandInk: "#f2e7d3", photo: "film-advisor", font: "D Frank", weight: 500, split: false },
  fitness: { bg: "#191412", ink: "#efe6da", accent: "#c81f2b", on: "#ffffff", band: "#8a4a2c", bandInk: "#fff3e4", photo: "film-fitness", font: "D Secular", weight: 400, split: false },
  catering: { bg: "#21110b", ink: "#f8ead6", accent: "#f8ead6", on: "#21110b", band: "#5a1426", bandInk: "#f8ead6", photo: "film-catering", font: "D Suez", weight: 400, split: false },
  flowers: { bg: "#fff6f3", ink: "#1f4a34", accent: "#1f4a34", on: "#fff6f3", band: "#f6d3da", bandInk: "#1f4a34", photo: "film-flowers", font: "D Bellefair", weight: 400, split: false },
  wood: { bg: "#2b1d13", ink: "#ecdcc2", accent: "#ecdcc2", on: "#2b1d13", band: "#ecdcc2", bandInk: "#2b1d13", photo: "film-wood", font: "D David", weight: 700, split: false },
  barber: { bg: "#17181a", ink: "#f3f1ec", accent: "#c5282f", on: "#ffffff", band: "#f3f1ec", bandInk: "#17181a", photo: "film-barber", font: "D Secular", weight: 400, split: false },
  stage: { bg: "#131112", ink: "#f4ece9", accent: "#eab0b9", on: "#1b1315", band: "#f4ece9", bandInk: "#131112", photo: "film-stage", font: "D Karantina", weight: 700, split: false },
};
const FILES: Record<string, string> = { "D Assistant": "assistant", "D Frank": "frank-ruhl-libre", "D Secular": "secular-one", "D Suez": "suez-one", "D Bellefair": "bellefair", "D David": "david-libre", "D Karantina": "karantina" };
const GOAL: Record<string, string> = { call: "להתקשר עכשיו", message: "לשלוח הודעה", come: "איך מגיעים", form: "להשאיר פרטים" };

const photos = new Map<string, HTMLImageElement>();
const fonts = new Set<string>();
/** Loads the photo and lettering of one style; resolves even if one of them fails. */
export async function loadSkin(style: string): Promise<void> {
  const s = SKINS[style] ?? SKINS[""];
  const jobs: Promise<unknown>[] = [document.fonts.load(`900 40px "Heebo Site"`, "אתר")];
  if (s.photo && !photos.has(s.photo)) {
    const img = new Image();
    img.src = `/images/business-website/photos/${s.photo}-900.webp`;
    photos.set(s.photo, img);
    jobs.push(img.decode());
  }
  const file = FILES[s.font];
  if (file && !fonts.has(file)) {
    fonts.add(file);
    for (const [part, range] of [["hebrew", "U+0590-05FF"], ["latin", "U+0000-00FF"]]) {
      const f = new FontFace(s.font, `url(/fonts/demo/${file}-${part}.woff2)`, { unicodeRange: range, weight: "200 900" });
      document.fonts.add(f);
      jobs.push(f.load());
    }
  }
  await Promise.allSettled(jobs);
}

const ease = (k: number) => 1 - Math.pow(1 - k, 3);

/** Remembers when each part last changed, so only that part is drawn in again. */
export class SitePainter {
  private seen = new Map<string, { v: string; t: number }>();
  private active = false;
  /** Where the photo sits, as texture coordinates (left, bottom, right, top); the 3D screen moves the picture inside it. */
  photoRect: [number, number, number, number] | null = null;
  /** The right side of the photo fades into the text (full-width heroes). */
  soft = false;
  /** The client's own picture, once he uploaded one. */
  own: HTMLImageElement | null = null;
  constructor(readonly canvas: HTMLCanvasElement, readonly phone: boolean, private still: boolean) {}

  private rev(key: string, value: string, now: number): number {
    const s = this.seen.get(key);
    if (!s || s.v !== value) this.seen.set(key, { v: value, t: now });
    if (this.still) return 1;
    const k = Math.min(1, (now - this.seen.get(key)!.t) / 750);
    if (k < 1) this.active = true;
    return ease(k);
  }

  /** Returns true while something is still drawing itself in. */
  paint(look: Look, now: number): boolean {
    this.active = false;
    const c = this.canvas.getContext("2d")!;
    const { width: W, height: H } = this.canvas;
    const ph = this.phone;
    const u = ph ? W / 100 : W / 160;
    const wire = look.mode === "wire";
    const s = wire ? SKINS[""] : (SKINS[look.style] ?? SKINS[""]);
    const top = ph ? 0 : u * 8;
    c.save();
    c.direction = "rtl";
    c.textAlign = "right";
    c.textBaseline = "alphabetic";
    c.filter = look.mode === "sketch" ? "grayscale(1)" : "none";

    // paper, with the new style wiping in over the old one
    const kStyle = this.rev("style", look.style + look.mode, now);
    c.fillStyle = s.bg;
    c.fillRect(0, 0, W, H);

    const m = ph ? u * 7 : u * 9;
    const right = W - m;
    const heroTop = top + (ph ? u * 17 : u * 11);
    const heroH = ph ? u * 118 : u * 47;
    const photo = this.own ?? photos.get(s.photo);
    const ready = !!photo && photo.complete && photo.naturalWidth > 0;
    const box = s.split ? (ph ? [0, heroTop + u * 72, W, u * 50] : [0, heroTop, W * 0.46, heroH]) : [0, heroTop, W, heroH];
    const [px, py, pw, phh] = box;
    this.photoRect = ready && !wire && kStyle === 1 ? [px / W, 1 - (py + phh) / H, (px + pw * (s.split || ph ? 1 : 0.6)) / W, 1 - py / H] : null;
    this.soft = !s.split;
    if (ready && !wire) {
      c.save();
      c.beginPath();
      c.rect(px, py, pw * kStyle, phh);
      c.clip();
      const z = Math.max(pw / photo!.naturalWidth, phh / photo!.naturalHeight) * (1.12 - 0.12 * kStyle);
      const iw = photo!.naturalWidth * z, ih = photo!.naturalHeight * z;
      c.drawImage(photo!, px + (pw - iw) / 2, py + (phh - ih) / 2, iw, ih);
      if (!s.split) {
        const g = c.createLinearGradient(ph ? 0 : W, ph ? py + phh : 0, ph ? 0 : W * 0.15, ph ? py : 0);
        g.addColorStop(0, s.bg);
        g.addColorStop(0.45, s.bg + "cc");
        g.addColorStop(1, s.bg + "00");
        c.fillStyle = g;
        c.fillRect(px, py, pw, phh);
      }
      c.restore();
    } else {
      // no photo yet: the frame where it will hang
      c.strokeStyle = "#b5b2a8";
      c.lineWidth = u * 0.35;
      c.setLineDash([u * 1.6, u * 1.2]);
      c.strokeRect(px + u * 3, py + u * 3, pw - u * 6, phh - u * 6);
      c.setLineDash([]);
      c.beginPath();
      c.moveTo(px + u * 3, py + u * 3); c.lineTo(px + pw - u * 3, py + phh - u * 3);
      c.moveTo(px + pw - u * 3, py + u * 3); c.lineTo(px + u * 3, py + phh - u * 3);
      c.globalAlpha = 0.35;
      c.stroke();
      c.globalAlpha = 1;
    }

    const font = (size: number, w: number = s.weight, f = s.font) => (c.font = `${w} ${size}px "${f}", "Heebo Site", Arial`);
    const wipe = (k: number, x: number, y: number, w: number, h: number, fn: () => void) => {
      if (k <= 0) return;
      c.save();
      c.beginPath();
      c.rect(x - w * k - u, y - u, w * k + u * 2, h + u * 2);
      c.clip();
      fn();
      c.restore();
    };
    const bars = (x: number, y: number, widths: number[], h: number) => {
      c.fillStyle = wire || !look.style ? "#d6d4cc" : s.ink + "33";
      widths.forEach((w, i) => c.fillRect(x - w, y + i * h * 1.7, w, h));
    };
    const lines = (text: string, max: number, limit: number) => {
      const out: string[] = [];
      let line = "";
      for (const word of text.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (c.measureText(next).width > max && line) { out.push(line); line = word; } else line = next;
      }
      if (line) out.push(line);
      if (out.length > limit) out[limit - 1] = `${out[limit - 1].replace(/[,.\s]+$/, "")}...`;
      return out.slice(0, limit);
    };

    // header
    if (look.style === "contractor" && !wire && !ph) {
      for (let x = -u * 6; x < W; x += u * 6) {
        c.fillStyle = s.accent;
        c.beginPath();
        c.moveTo(x, heroTop); c.lineTo(x + u * 3, heroTop); c.lineTo(x + u * 5, heroTop - u * 1.8); c.lineTo(x + u * 2, heroTop - u * 1.8);
        c.fill();
      }
    }
    const headY = top + (ph ? u * 11.4 : u * 6.6);
    if (look.name) wipe(this.rev("name", look.name, now), right, top, W * 0.5, u * 14, () => { c.fillStyle = s.ink; font(ph ? u * 6.4 : u * 3.7); c.fillText(look.name, right, headY, W * 0.5); });
    else bars(right, headY - u * 3, [W * 0.16], u * 2.6);
    if (ph) { c.fillStyle = s.ink; for (let i = 0; i < 3; i++) c.fillRect(m, headY - u * 5 + i * u * 2.3, u * 7, u * 0.9); }
    else { c.fillStyle = s.ink; font(u * 2.1, 600, "Heebo Site"); ["שירותים", "עלינו", "צור קשר"].forEach((t, i) => c.fillText(t, W * 0.42 - i * u * 13, headY)); }

    // headline and what the business does
    const tw = s.split && !ph ? W * 0.44 : ph ? W - m * 2 : W * 0.55;
    let y = heroTop + (ph ? (s.split ? u * 14 : u * 46) : u * 13);
    const title = look.headline || look.name;
    if (title) {
      const size = ph ? u * 11.5 : u * 8.2;
      font(size);
      const ls = lines(title, tw, 2);
      wipe(this.rev("title", title + look.style, now), right, y - size, tw, size * 2.6, () => { c.fillStyle = s.ink; font(size); ls.forEach((l, i) => c.fillText(l, right, y + i * size * 1.02, tw)); });
      y += (ls.length - 1) * size * 1.02 + (ph ? u * 9 : u * 6.5);
    } else { bars(right, y - u * 6, [tw * 0.9, tw * 0.6], u * 5); y += u * 13; }
    if (look.what) {
      const size = ph ? u * 5 : u * 2.7;
      font(size, 500, "Heebo Site");
      const ls = lines(look.what, tw * 0.96, 3);
      wipe(this.rev("what", look.what, now), right, y - size, tw, size * 4.4, () => { c.fillStyle = s.ink; font(size, 500, "Heebo Site"); ls.forEach((l, i) => c.fillText(l, right, y + i * size * 1.4)); });
      y += ls.length * size * 1.4;
    } else { bars(right, y - u * 2, [tw * 0.8, tw * 0.7], ph ? u * 3 : u * 1.7); y += u * 7; }

    // the one button that matters
    const bw = ph ? W - m * 2 : u * 30, bh = ph ? u * 14 : u * 8.4;
    y += ph ? u * 2 : u * 1.4;
    const kGoal = this.rev("goal", look.goal, now);
    if (look.goal && !wire) {
      const pop = this.still ? 1 : 0.86 + 0.14 * kGoal;
      c.save();
      c.translate(right - bw / 2, y + bh / 2);
      c.scale(pop, pop);
      c.fillStyle = s.accent;
      c.fillRect(-bw / 2, -bh / 2, bw, bh);
      c.fillStyle = s.on;
      c.textAlign = "center";
      font(ph ? u * 6 : u * 3.2, 800, "Heebo Site");
      c.fillText(GOAL[look.goal] ?? "", 0, ph ? u * 2.1 : u * 1.1);
      c.restore();
    } else { c.strokeStyle = "#b5b2a8"; c.lineWidth = u * 0.4; c.strokeRect(right - bw, y, bw, bh); }

    // band: where to find the business
    const bandY = heroTop + heroH + (ph ? (s.split ? u * 8 : u * 4) : 0), bandH = ph ? u * 52 : u * 26;
    c.fillStyle = wire ? "#efeeea" : s.band;
    c.fillRect(0, bandY, W, H - bandY);
    const by = bandY + (ph ? u * 12 : u * 8);
    if (look.reach) {
      const kr = this.rev("reach", look.reach + look.place, now);
      const label = { visit: "בואו לבקר", area: "מגיעים אליכם", national: "עובדים בכל הארץ", both: "אצלנו, וגם בכל הארץ" }[look.reach];
      wipe(kr, right, bandY, W * (ph ? 0.9 : 0.55), bandH, () => {
        c.fillStyle = wire ? "#222120" : s.bandInk;
        font(ph ? u * 7 : u * 4);
        c.fillText(label, right, by);
        const size = ph ? u * 4.6 : u * 2.6;
        font(size, 600, "Heebo Site");
        if (look.reach === "area") {
          let x = right, ty = by + (ph ? u * 9 : u * 6);
          for (const town of look.place.split(/[,،\n]| ו(?=\S{3,}$)/).map((t) => t.trim()).filter(Boolean).slice(0, 6)) {
            const w = c.measureText(town).width + u * 4;
            if (x - w < (ph ? m : W * 0.46)) { x = right; ty += size * 2.6; }
            c.strokeStyle = c.fillStyle as string;
            c.lineWidth = u * 0.3;
            c.strokeRect(x - w, ty - size * 1.35, w, size * 2);
            c.fillText(town, x - u * 2, ty);
            x -= w + u * 1.6;
          }
        } else lines(look.place, W * (ph ? 0.8 : 0.42), 3).forEach((l, i) => c.fillText(l, right, by + (ph ? u * 9 : u * 5.4) + i * size * 1.4));
      });
      if ((look.reach === "visit" || look.reach === "both") && !ph) {
        // a small street map, with the pin landing on it
        const mx = m, mw = W * 0.36, my = bandY + u * 4, mh = u * 18;
        c.save();
        c.beginPath(); c.rect(mx, my, mw, mh); c.clip();
        c.fillStyle = wire ? "#e2e0da" : "#f3f1ea"; c.fillRect(mx, my, mw, mh);
        c.strokeStyle = wire ? "#fff" : "#cfccc0"; c.lineWidth = u * 1.5;
        for (const [a, b, d, e] of [[0, .3, 1, .5], [.2, 0, .35, 1], [.7, 0, .6, 1], [0, .85, 1, .75], [.85, 0, 1, .6]]) { c.beginPath(); c.moveTo(mx + mw * a, my + mh * b); c.lineTo(mx + mw * d, my + mh * e); c.stroke(); }
        const pinY = my + mh * 0.42 - (1 - kr) * u * 14;
        c.fillStyle = wire ? "#222120" : look.style === "contractor" ? "#262b2d" : s.accent === s.band ? s.bandInk : s.accent;
        c.beginPath(); c.arc(mx + mw * 0.63, pinY, u * 2.3, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(mx + mw * 0.63, pinY + u * 5); c.fill();
        c.restore();
      }
    } else bars(right, by - u * 3, [W * 0.3, W * 0.22], ph ? u * 4 : u * 2.4);

    // what is special: only the client's own words
    const points = look.special.split(/[,\n.]/).map((p) => p.trim()).filter(Boolean).slice(0, 3);
    if (points.length) {
      const k = this.rev("special", look.special, now);
      const sy = ph ? by + u * 34 : bandY + u * 27;
      const size = ph ? u * 4.8 : u * 2.7;
      c.fillStyle = wire ? "#222120" : s.bandInk;
      points.forEach((p, i) => {
        const x = ph ? right : right - i * W * 0.29, yy = ph ? sy + i * size * 1.9 : sy;
        c.globalAlpha = Math.max(0, Math.min(1, k * 3 - i));
        c.fillRect(x - u * 0.8, yy - size * 0.95, u * 0.8, size * 1.25);
        font(size, 700, "Heebo Site");
        lines(p, W * (ph ? 0.8 : 0.24), ph ? 1 : 2).forEach((l, n) => c.fillText(l, x - u * 2.4, yy + n * size * 1.25));
        c.globalAlpha = 1;
      });
    }

    // the address bar
    if (!ph) {
      c.filter = "none";
      c.fillStyle = "#d9d7d0"; c.fillRect(0, 0, W, top);
      c.fillStyle = "#fff"; c.fillRect(W * 0.18, u * 1.7, W * 0.64, top - u * 3.4);
      c.textAlign = "left"; c.direction = "ltr";
      font(u * 2.7, 600, "Heebo Site");
      const k = this.rev("domain", look.domain, now);
      const url = look.domain ? look.domain.slice(0, Math.ceil(look.domain.length * k)) : "";
      c.fillStyle = "#222120";
      if (url) c.fillText(url, W * 0.2, u * 5);
      else { c.fillStyle = "#c9c7bf"; c.fillRect(W * 0.2, u * 3.2, u * 26, u * 1.6); }
    }
    c.restore();
    return this.active;
  }
}
