// @ts-nocheck -- three ships without types here, like site-studio.ts.
/**
 * The opening of the sales page (Oded, 28.12.2026): a night drive on wet asphalt between giant screens that play the
 * sample sites. Scrolling is the car. The last screen is blank: the visitor writes the name of his business and sees it
 * on the film, because a sample is a starting point and not a catalogue.
 */
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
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

const NOISE = `
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export function mountRoad(section: HTMLElement, sites: Site[], own: OwnScreen, cb: { at(i: number, end: number): void }) {
  const host = section.querySelector<HTMLCanvasElement>("canvas[data-road]")!;
  const renderer = new THREE.WebGLRenderer({ canvas: host, antialias: true, alpha: true, powerPreference: "high-performance" });
  let W = host.clientWidth, H = host.clientHeight;
  const tall = W / H < 0.9;
  const cap = Math.min(devicePixelRatio || 1, 1.5);
  let ratio = cap;
  THREE.ColorManagement.enabled = false;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the pictures are shown as they are
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color("#1a1814");
  scene.background = fogColor;
  const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 260);
  // on a squarer window the view opens upwards, so the screens beside the road are never cut
  const lens = () => { camera.fov = tall ? 60 : (Math.atan(Math.tan((22 * Math.PI) / 180) * Math.max(1, 1.78 / (W / H))) * 360) / Math.PI; };
  lens();

  const GAP = 15, FIRST = 15, N = sites.length, END = FIRST + N * GAP + 14;
  const sw = tall ? 4.1 : 9.6, sh = tall ? 8.87 : 6, sx = tall ? 3.25 : 7.7, lift = tall ? 1.0 : 1.35, turn = tall ? 0.42 : 0.5, half = tall ? 1.45 : 3.1;

  /* sky: the last light behind low hills */
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(760, 220), new THREE.ShaderMaterial({
    depthWrite: false, uniforms: {},
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;${NOISE}
void main(){float y=v.y*220.,x=v.x*760.;
 float hill=5.+9.*fbm(vec2(x*.035,1.))+2.*n(vec2(x*.22,3.));
 vec3 c=mix(vec3(.47,.37,.235),vec3(.075,.077,.062),smoothstep(0.,42.,y-3.));
 c+=vec3(.06,.045,.02)*fbm(vec2(x*.02,y*.09))*smoothstep(50.,8.,y);
 c=mix(vec3(.030,.029,.024),c,smoothstep(0.,.5,y-hill));
 float l=step(.988,h(floor(vec2(x*1.1,y*1.3))))*step(y,hill-1.)*step(1.,y);
 c+=vec3(.75,.55,.28)*l*.55;
 gl_FragColor=vec4(c+(h(v*913.)-.5)*.012,1.);}`,
  }));
  scene.add(sky);

  /* screens */
  const loader = new THREE.TextureLoader();
  const black = new THREE.MeshBasicMaterial({ color: "#0b0b09" });
  const halo = (() => {
    const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }), x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,.8)"); g.addColorStop(0.45, "rgba(255,255,255,.17)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const lamp = Array.from({ length: N + 1 }, () => new THREE.Vector4(0, 0, 0, 0)); // x, z of each screen, for the light on the road
  const glow = Array.from({ length: N + 1 }, () => new THREE.Color("#3a352b"));
  const average = (img, i, mat) => {
    const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    c.drawImage(img, 0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    const k = 0.62 / Math.max(0.2, Math.max(r, g, b) / 255) * (0.35 + Math.max(r, g, b) / 255);
    glow[i].setRGB((r / 255) * k, (g / 255) * k, (b / 255) * k);
    mat.color.copy(glow[i]);
  };
  const board = (w, h, x, z, ry) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const y = lift + h / 2;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, fog: { value: fogColor }, on: { value: 0 }, amp: { value: 1 } },
      vertexShader: "varying vec2 v;varying float d;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}",
      // seen from close, the picture is made of lamps
      fragmentShader: `uniform sampler2D t;uniform vec3 fog;uniform float on,amp;varying vec2 v;varying float d;
void main(){vec3 c=texture2D(t,v).rgb;
 vec2 g=abs(fract(v*vec2(${(w * 34).toFixed(1)},${(h * 34).toFixed(1)}))-.5);
 float near=smoothstep(7.,3.,d);
 c*=mix(1.,.72+.5*smoothstep(.5,.18,max(g.x,g.y)),near*.8);
 c=pow(c,vec3(.9))*1.12*on*amp;
 gl_FragColor=vec4(mix(fog,c,exp(-d*.0095)),1.);}`,
    }));
    pic.position.set(0, y, 0.09);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, h + 0.28, 0.14), black);
    back.position.y = y;
    const air = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.1, h * 2.2), new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: "#2a261f", opacity: 1 }));
    air.position.set(0, y, -0.2);
    g.add(back, pic, air);
    for (const k of [-0.32, 0.32]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, lift, 0.16), black);
      post.position.set(w * k, lift / 2, 0);
      g.add(post);
    }
    scene.add(g);
    return { g, pic: pic.material, air: air.material };
  };
  const boards = sites.map((s, i) => {
    const side = i % 2 ? 1 : -1, z = -(FIRST + i * GAP);
    const b = board(sw, sh, side * sx, z, -side * turn);
    lamp[i].set(side * (sx - 1), z + 1.6, tall ? 3.4 : 5.6, 0);
    loader.load(`/images/business-website/${own.say.dir}${s.id}-${tall ? "mobile" : "desktop"}.webp`, (t) => {
      b.pic.uniforms.t.value = t;
      b.pic.uniforms.on.value = 1;
      average(t.image, i, b.air);
      wake();
    });
    const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
    return { ...b, z, side, v, still: null, film: null, url: `/videos/business-website/${own.say.dir}${s.id}-${tall ? "mobile" : "desktop"}.mp4` };
  });
  const lastW = tall ? 6.4 : 13.6, last = board(lastW, lastW * 0.5625, 0, -END, 0);
  if (tall) last.g.position.y = 0.6;
  const ownTex = new THREE.CanvasTexture(own.canvas);
  ownTex.generateMipmaps = false;
  ownTex.minFilter = THREE.LinearFilter;
  last.pic.uniforms.t.value = ownTex;
  last.pic.uniforms.on.value = 1;
  last.air.color.set("#4a4334");
  lamp[N].set(0, -END + 2.4, 7.5, 0);
  let paintOwn = true;
  own.ready = () => { paintOwn = true; own.photo.naturalWidth && average(own.photo, N, last.air); wake(); };

  /* the words painted on the road */
  const words = Object.assign(document.createElement("canvas"), { width: 1024, height: 512 });
  document.fonts.load(`700 40px "${own.say.face}"`, own.say.road[0]).then(() => {
    const c = words.getContext("2d");
    c.fillStyle = "#fff"; c.textAlign = "center"; c.direction = "rtl";
    c.font = `${own.say.dir ? 400 : 700} ${own.say.size}px "${own.say.face}"`;
    c.fillText(own.say.road[0], 512, 232, 1000);
    c.fillText(own.say.road[1], 512, 478, 1000);
    wordTex.needsUpdate = true;
    wake();
  });
  const wordTex = new THREE.CanvasTexture(words);
  wordTex.anisotropy = 8;

  /* wet asphalt: a true mirror of the scene, broken by the stones, with light falling on it from every screen */
  const wordZ = -(FIRST + (N - 1) * GAP + (tall ? 11.5 : 13.5)), wordL = tall ? 5.6 : 8.4, wordW = half * 1.72;
  const road = new Reflector(new THREE.PlaneGeometry(120, END + 60), {
    textureWidth: Math.round(W * 0.6), textureHeight: Math.round(H * 0.6), clipBias: 0.002, multisample: 0,
    shader: {
      name: "wet-road",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, words: { value: null }, lamp: { value: null }, glow: { value: null }, eye: { value: null }, fogc: { value: null }, time: { value: 0 } },
      vertexShader: "uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D tDiffuse,words;uniform vec4 lamp[${N + 1}];uniform vec3 glow[${N + 1}];uniform vec3 eye,fogc;uniform float time;varying vec4 q;varying vec3 w;${NOISE}
void main(){
 float d=distance(eye,w),sharp=exp(-d*.075);
 vec2 g=w.xz;
 float stone=mix(.5,n(g*31.)*.55+n(g*67.)*.45,sharp),pit=mix(.5,n(g*19.+9.),sharp);
 float pool=smoothstep(.43,.62,fbm(g*vec2(.55,.23)+3.));
 float ax=abs(w.x),H=${half.toFixed(2)};
 float onroad=smoothstep(H+.75,H+.35,ax);
 vec3 base=mix(vec3(.040,.039,.030)*(.6+.8*fbm(g*1.7)),vec3(.052,.050,.046)*(.45+1.1*stone),onroad);
 // paint
 float wear=smoothstep(.16,.44,stone*.6+.4*fbm(g*3.1));
 float dash=smoothstep(.085,.065,ax)*step(fract(w.z/5.),.56)*step(${(wordZ + wordL / 2 + 5).toFixed(1)},w.z);
 float edge=smoothstep(.06,.045,abs(ax-H));
 vec2 tw=vec2(w.x/${wordW.toFixed(2)}+.5,.5-(w.z-(${wordZ.toFixed(2)}))/${wordL.toFixed(2)});
 float txt=(tw.x>0.&&tw.x<1.&&tw.y>0.&&tw.y<1.)?texture2D(words,tw).r:0.;
 float line=smoothstep(.32,.29,abs(w.z-(${(wordZ - wordL / 2 - 1.1).toFixed(2)})))*step(ax,H);
 float paint=max(max(dash,edge),max(txt,line))*wear;
 base=mix(base,vec3(.66,.64,.57)*(.75+.35*stone),paint*.92);
 // light: the headlights, and every screen
 vec2 to=w.xz-eye.xz;float ahead=-to.y;
 float beam=exp(-pow(abs(to.x)/(1.1+ahead*.17),2.))*smoothstep(.8,4.,ahead)*exp(-ahead*.085);
 vec3 lit=vec3(.42,.40,.35)+vec3(3.1,2.75,2.2)*beam;
 for(int i=0;i<${N + 1};i++){vec2 o=(w.xz-lamp[i].xy)/lamp[i].z;lit+=glow[i]*13.*exp(-dot(o,o)*1.2);}
 vec3 c=base*lit;
 // mirror, stretched towards the eye as wet ground does
 float rough=mix(.020,.0035,pool)*(.35+.65*sharp)+.0025;
 vec2 u=q.xy/q.w+(vec2(pit,stone)-.5)*vec2(.018,.05)*mix(1.,.12,pool)*sharp;
 vec3 m=vec3(0.);float s=0.;
 for(int i=-4;i<=4;i++){float f=float(i),k=exp(-f*f*.13);m+=texture2D(tDiffuse,u+vec2((h(g*91.+f)-.5)*rough*.7,f*rough)).rgb*k;s+=k;}
 m/=s;
 vec3 e=normalize(eye-w);float fr=.05+.95*pow(1.-max(e.y,0.),4.2);
 c+=m*fr*mix(.62,1.12,pool)*mix(.4,1.,onroad)*(1.-paint*.55);
 c=mix(fogc,c,exp(-d*.0125));
 gl_FragColor=vec4(c,1.);}`,
    },
  });
  road.rotation.x = -Math.PI / 2;
  road.position.z = -(END + 60) / 2 + 20;
  Object.assign(road.material.uniforms.words, { value: wordTex });
  road.material.uniforms.lamp.value = lamp;
  road.material.uniforms.glow.value = glow;
  road.material.uniforms.eye.value = camera.position;
  road.material.uniforms.fogc.value = fogColor;
  scene.add(road);

  /* a thin drizzle, visible where there is light */
  const DROPS = tall ? 260 : 520;
  const rainPos = new Float32Array(DROPS * 6), seed = Array.from({ length: DROPS }, () => [Math.random() * 24 - 12, Math.random() * 9, -Math.random() * 26, 7 + Math.random() * 5]);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: "#cfc7b4", transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }));
  rain.frustumCulled = false;
  scene.add(rain);

  /* the drive */
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  let born = 0, want = 0, at = -1, seen = false, run = true, raf = 0, prev = 0, slow = 0, count = 0, still = 0;
  const FROM = tall ? 13 : 12, STOP = tall ? 15 : 17; // how far from the last screen the car stops
  const read = () => {
    const r = section.getBoundingClientRect();
    want = Math.min(1, Math.max(0, (parseFloat(getComputedStyle(section).getPropertyValue("--head")) - r.top) / Math.max(1, r.height - host.clientHeight)));
  };
  const place = (p, now) => {
    const DRIVE = 0.86, u = Math.min(1, p / DRIVE) * N; // one unit is one screen
    const soft = u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.62;
    const close = ease((p - DRIVE + 0.09) / 0.17);
    // before the first scroll the car rolls a little by itself, then waits
    const roll = p < 0.05 && now ? ease((now - born) / 6500) * (tall ? 4.2 : 4.6) * (1 - ease(p / 0.05)) : 0;
    const zDrive = FROM - soft * GAP - roll;
    const z = zDrive + (-(END - STOP) - zDrive) * close;
    let lx = 0, sway = 0;
    for (const b of boards) {
      const a = z - b.z, k = Math.exp(-(((a - FROM + 1) / 5.4) ** 2));
      lx += b.side * k * (tall ? 2.3 : 4.1);
      sway -= b.side * k * (tall ? 0.55 : 0.7);
    }
    const free = 1 - close;
    camera.position.set(sway * free + Math.sin(now * 0.00031) * 0.05, (tall ? 1.75 : 1.62) + close * (tall ? 1.5 : 1.7) + Math.sin(now * 0.0011) * 0.012, z);
    camera.lookAt(lx * free, (tall ? 3.3 : 2.7) + close * (tall ? 0.3 : 1.3), z - 10);
    camera.rotateZ(-lx * free * 0.004);
    // make room for the words: beside the scene on a wide screen, under it on a phone
    const intro = 1 - ease(p / 0.045);
    const dx = tall ? 0 : intro * 0.13 + close * 0.17, dy = tall ? intro * 0.22 + close * 0.2 : 0;
    camera.setViewOffset(W, H, dx * W, dy * H, W, H);
    camera.updateMatrixWorld();
    sky.position.set(camera.position.x * 0.6, 105, z - 190);
    const near = boards.findIndex((b) => z - b.z > (tall ? 7 : 6.5));
    const i = p < 0.035 ? -1 : close > 0.45 || near < 0 ? N : near;
    if (i !== at) { at = i; films(); }
    cb.at(i, close);
    return close;
  };
  function films() {
    boards.forEach((b, i) => {
      const on = seen && run && (i === at || i === at + 1 || (at < 0 && i < 2));
      if (!on) return void b.v.pause();
      setVideo(b.v, b.url).then(() => b.v.play()).then(() => {
        if (b.film) return;
        b.film = new THREE.VideoTexture(b.v);
        b.film.colorSpace = THREE.NoColorSpace;
        b.pic.uniforms.t.value = b.film;
      }).catch(() => {});
    });
    own.play(seen && run && at >= N - 1);
  }
  let p = 0;
  const frame = (now) => {
    raf = 0;
    if (!seen) return;
    const dt = Math.min(60, now - (prev || now));
    prev = now;
    p += (want - p) * (1 - Math.exp(-dt / 170));
    if (Math.abs(want - p) < 0.00002) p = want;
    born ||= now;
    const close = place(p, run ? now : 0);
    if (close > 0 || paintOwn || at >= N - 1) { paintOwn = own.draw(now); ownTex.needsUpdate = true; }
    for (let i = 0; i < DROPS; i++) {
      const s = seed[i], y = 9 - ((s[1] + (run ? now * 0.001 * s[3] : 0)) % 9), z = camera.position.z + s[2], x = camera.position.x + s[0];
      rainPos.set([x, y, z, x + 0.02, y + 0.3, z], i * 6);
    }
    rainGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
    if (!host.dataset.on) { host.dataset.on = "1"; section.dataset.live = "1"; }
    // a slow device gets fewer pixels, never fewer frames of thought
    if (run && dt < 60 && ++count > 40) { slow = slow * 0.95 + dt * 0.05; if (slow > 25 && ratio > 0.75) { ratio = Math.max(0.75, ratio - 0.25); size(); slow = 0; count = 0; } }
    still = run || p !== want || paintOwn ? 0 : still + 1;
    if (still < 3) raf = requestAnimationFrame(frame);
  };
  function wake() { still = 0; if (!raf && seen) { prev = 0; raf = requestAnimationFrame(frame); } }
  function size() {
    W = host.clientWidth; H = host.clientHeight;
    camera.aspect = W / H;
    lens();
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    road.getRenderTarget().setSize(Math.round(W * ratio * 0.5), Math.round(H * ratio * 0.5));
    camera.updateProjectionMatrix();
  }
  size();
  read();
  p = want;
  addEventListener("scroll", () => { read(); wake(); }, { passive: true });
  let lastWidth = innerWidth;
  addEventListener("resize", () => { if (innerWidth === lastWidth && tall) return; lastWidth = innerWidth; size(); read(); wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; films(); wake(); }).observe(host);
  return { wake: () => { paintOwn = true; if (at >= N - 1) films(); wake(); }, motion(on: boolean) { run = on; films(); wake(); } };
}
