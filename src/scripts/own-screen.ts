// @ts-nocheck -- canvas drawing shared by the road scene and its flat version.
/**
 * The visitor's own screen: his name over the chosen film (Oded, 28.12.2026: a sample is a starting point and not a
 * catalogue). Drawn on a canvas, so the road can hang it over the asphalt and a browser without WebGL can show it flat.
 */
import { loadSkin, SKINS } from "../lib/site-orders/paint-site";
import { setVideo } from "./video-source";

interface Site { id: string; kind: string; name: string; colors: readonly (readonly string[])[] }

/** The words inside the scene. Arabic: /ar/services/business-website/ (Oded, 29.12.2026). */
export const SCENE = {
  he: { dir: "", name: "שם העסק", here: "השם שלך כאן", trade: "מה שאתם עושים", menu: "ראשי    שירותים    גלריה    צור קשר", call: "ליצירת קשר", road: ["נקודת", "פתיחה"], face: "Karantina", size: 300, body: "Heebo Site" },
  ar: { dir: "ar/", name: "اسم المصلحة", here: "اسمك هنا", trade: "ماذا تعملون", menu: "الرئيسية    الخدمات    المعرض    اتصلوا بنا", call: "للاتصال", road: ["نقطة", "انطلاق"], face: "Lalezar", size: 230, body: "Noto Arabic" },
};

/** The client's own screen: his name over the chosen film. Also used flat, without WebGL. */
export class OwnScreen {
  canvas = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 });
  video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
  photo = new Image();
  name = "";
  trade = "";
  tone = 0;
  born = 0;
  site: Site;
  ready: () => void = () => {};
  constructor(site: Site, private clip: (id: string) => string, public say = SCENE.he) { this.set(site); }
  set(site: Site) {
    this.site = site;
    this.born = performance.now();
    this.photo = new Image();
    this.photo.onload = () => this.ready();
    this.photo.src = this.clip(site.id).replace(".mp4", ".webp");
    loadSkin(site.id).then(() => this.ready());
  }
  play(on: boolean) {
    if (!on) return void this.video.pause();
    setVideo(this.video, this.clip(this.site.id)).then(() => this.video.play()).catch(() => {});
  }
  draw(now: number) {
    const c = this.canvas.getContext("2d"), W = 1280, H = 720, t = this.say, s = t.dir ? { ...SKINS[this.site.id], font: t.face, weight: 400 } : SKINS[this.site.id];
    const [deep, light] = this.site.colors[this.tone];
    const src = this.video.readyState > 1 && this.video.dataset.file === this.clip(this.site.id) ? this.video : this.photo.complete && this.photo.naturalWidth ? this.photo : null;
    c.fillStyle = "#141311";
    c.fillRect(0, 0, W, H);
    if (src) c.drawImage(src, 0, 0, W, H);
    const g = c.createLinearGradient(W, 0, 120, 0);
    g.addColorStop(0, `${deep}f5`);
    g.addColorStop(0.42, `${deep}b8`);
    g.addColorStop(1, `${deep}00`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // the lighter of the two colours of the palette carries the lettering when it can be read on the darker one
    const lum = (h: string) => [1, 3, 5].reduce((n, i, k) => n + parseInt(h.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0);
    const ink = lum(light) > 150 ? light : "#f6f1e8";
    const wordy = this.name.trim();
    c.direction = "rtl";
    c.textAlign = "right";
    c.fillStyle = ink;
    c.font = `${s.weight} 34px "${s.font}"`;
    c.fillText(wordy || t.name, W - 70, 78);
    c.font = `400 22px "${t.dir ? t.body : s.font}"`;
    c.textAlign = "left";
    c.fillText(t.menu, 70, 76);
    c.textAlign = "right";
    const k = Math.min(1, (now - this.born) / 700), e = 1 - (1 - k) ** 3;
    const lines = this.lines(c, wordy || t.here, s);
    c.globalAlpha = wordy ? 1 : 0.62;
    lines.rows.forEach((l, i) => c.fillText(l, W - 70 + (1 - e) * 46, 470 - (lines.rows.length - 1) * lines.size * 0.5 + i * lines.size * 1.02));
    c.globalAlpha = 1;
    c.font = `400 27px "${t.dir ? t.body : s.font}"`;
    c.fillText(this.trade || t.trade, W - 70, 470 + (lines.rows.length - 1) * lines.size * 0.52 + 58);
    const bw = 232, y = 610 + (lines.rows.length > 1 ? 14 : 0);
    c.fillStyle = lum(light) > 150 ? light : ink;
    if (this.site.id === "barber" || this.site.id === "fitness") c.fillStyle = light;
    const btn = c.fillStyle as string;
    c.beginPath(); c.roundRect(W - 70 - bw, y - 40, bw, 62, 5); c.fill();
    c.fillStyle = lum(btn) > 130 ? "#1c1a17" : "#fff";
    c.textAlign = "center";
    c.font = `700 25px "${t.body}", sans-serif`;
    c.fillText(t.call, W - 70 - bw / 2, y);
    return k < 1;
  }
  private lines(c, name: string, s) {
    const words = name.split(/\s+/);
    for (let size = 150; ; size -= 6) {
      c.font = `${s.weight} ${size}px "${s.font}"`;
      if (c.measureText(name).width < 860 && size <= 150) return { rows: [name], size };
      if (words.length > 1 && size <= 132) {
        let best = [name, ""], w = 1e9;
        for (let i = 1; i < words.length; i++) {
          const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")], m = Math.max(...pair.map((p) => c.measureText(p).width));
          if (m < w) [w, best] = [m, pair];
        }
        if (w < 860) return { rows: best, size };
      }
      if (size < 50) return { rows: [name], size };
    }
  }
}
