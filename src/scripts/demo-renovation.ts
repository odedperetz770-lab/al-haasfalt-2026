// @ts-nocheck -- three ships without types here, like demo-tiles.ts.
/** "נועה אבני": one flat, seventy working days. The visitor drags the day and the flat is taken apart and built again. */
import { gsap } from "gsap";
import { cinema } from "./demo-film";

const clamp = (x) => Math.min(1, Math.max(0, x));
const soft = (x) => x * x * (3 - 2 * x);
const out = (x) => 1 - (1 - x) ** 3;

export async function start() {
  const moving = cinema();
  const root = document.querySelector<HTMLElement>("[data-days]")!;
  const slider = root.querySelector<HTMLInputElement>("input[type=range]")!;
  const stages = [...root.querySelectorAll<HTMLElement>("[data-stage]")];
  const jumps = [...root.querySelectorAll<HTMLButtonElement>("[data-jump]")];
  const num = root.querySelector("[data-day]")!, paidEl = root.querySelector("[data-paid]")!, play = root.querySelector<HTMLButtonElement>("[data-play]")!;
  const name = root.querySelector("[data-name]")!;
  const LAST = Number(slider.max);
  const st = { d: 0 };
  let scene3d = (_: number) => {};
  let shown = -1;
  const paint = () => {
    const d = st.d, i = Math.max(0, stages.findIndex((s) => d <= Number(s.dataset.to)));
    num.textContent = String(Math.max(1, Math.round(d)));
    slider.value = String(d);
    slider.setAttribute("aria-valuetext", `יום ${Math.max(1, Math.round(d))} מתוך ${LAST}`);
    root.style.setProperty("--at", String(d / LAST));
    if (i !== shown) {
      shown = i;
      name.textContent = `${jumps[i].textContent}, ${stages[i].querySelector("h3 span")!.textContent}`;
      stages.forEach((s, k) => s.toggleAttribute("data-on", k === i));
      jumps.forEach((b, k) => { b.setAttribute("aria-pressed", String(k === i)); b.toggleAttribute("data-done", k < i); });
    }
    // money moves only when a stage is finished
    const paid = stages.reduce((sum, s) => sum + (Math.round(d) >= Number(s.dataset.to) ? Number(s.dataset.pay) : 0), 0);
    paidEl.textContent = paid.toLocaleString("he-IL");
    scene3d(d);
  };
  let run: gsap.core.Tween | null = null;
  const label = () => { const on = !!run?.isActive(); play.textContent = on ? "לעצור" : st.d >= LAST ? "מההתחלה" : "להריץ את הימים"; };
  const halt = () => { run?.kill(); run = null; label(); };
  const to = (d: number, seconds: number, ease = "power2.inOut") => {
    run?.kill();
    if (!moving || !seconds) { st.d = d; paint(); return label(); }
    run = gsap.to(st, { d, duration: seconds, ease, onUpdate: paint, onComplete: () => { run = null; label(); } });
    gsap.delayedCall(0.05, label);
  };
  slider.addEventListener("input", () => { halt(); st.d = Number(slider.value); paint(); label(); });
  jumps.forEach((b, k) => b.addEventListener("click", () => to(Number(stages[k].dataset.to), 1.6)));
  play.addEventListener("click", () => {
    if (run?.isActive()) return halt();
    if (st.d >= LAST) st.d = 0;
    to(LAST, ((LAST - st.d) / LAST) * 18, "none");
  });
  paint(); label();

  const box = root.querySelector<HTMLElement>("[data-flat]")!;
  await new Promise<void>((go) => new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "70% 0px" }).observe(box));
  let THREE, r;
  const canvas = box.querySelector("canvas")!;
  try { THREE = await import("three"); r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return; }
  const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.02;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.05).texture;
  scene.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(24, 1, 1, 90);
  const sun = new THREE.DirectionalLight("#fff1dc", 2.6);
  sun.position.set(9.5, 11, 11);
  sun.target.position.set(4.2, 0, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 32 });
  sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const W = 9, D = 7, H = 2.6; // metres
  const steps: ((d: number) => void)[] = [];
  const S = (d, a, b) => clamp((d - a) / (b - a));
  const mat = (color, roughness = 0.8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const box3 = (w, h, d, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const cyl = (a, b, h, m, x, y, z, parent = scene) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 28), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const css = (n) => getComputedStyle(root.closest(".page")!).getPropertyValue(n).trim();
  const tex = (n) => { const t = new THREE.TextureLoader().load(`/images/demo-tiles/${n}.webp`, () => wake()); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

  /* ---- slab and walls. A wall is stripped, plastered and painted along its length ---- */
  box3(W + 0.36, 0.24, D + 0.36, mat("#8f918c", 0.95), W / 2, -0.13, D / 2);
  const paintC = { value: new THREE.Color("#f2f0ea") }, accC = { value: new THREE.Color(css("--green") || "#2f5a4c") };
  const wipes = { strip: { value: 0 }, skim: { value: 0 }, coat: { value: 0 } };
  const wallMat = (axis, len, accent = false) => {
    const m = mat("#ffffff", 0.92);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uStrip: wipes.strip, uSkim: wipes.skim, uCoat: wipes.coat, uPaint: accent ? accC : paintC });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vW;uniform float uStrip,uSkim,uCoat;uniform vec3 uPaint;
float hh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float nn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
{ vec2 q=vec2(vW.${axis},vW.y);float s=q.x/${len.toFixed(1)};float g=nn(q*3.)*.7+nn(q*11.)*.3;
 vec3 old=mix(vec3(.66,.56,.36),vec3(.56,.46,.28),nn(q*1.3)*.7);
 vec3 bare=mix(vec3(.30,.29,.27),vec3(.46,.44,.41),g);
 vec2 br=vec2(q.x/.42+mod(floor(q.y/.2),2.)*.5,q.y/.2);vec2 bf=fract(br);
 float brick=smoothstep(.62,.7,nn(q*1.1+4.))*step(.04,bf.x)*step(.08,bf.y);
 bare=mix(bare,vec3(.38,.14,.07)*(.8+.4*hh(floor(br))),brick);
 vec3 skim=vec3(.72,.71,.68)*(.94+.08*g);
 vec3 c=mix(old,bare,step(s+(g-.5)*.16,uStrip*1.2-.1));
 c=mix(c,skim,step(s+(g-.5)*.05,uSkim*1.12-.06));
 c=mix(c,uPaint,step(s+(nn(vec2(q.y*9.,1.))-.5)*.06,uCoat*1.12-.06));
 if(vNormal.y>.0&&false)c*=.5;
 diffuseColor.rgb=c; }`);
    };
    return m;
  };
  const backM = wallMat("x", W), leftM = wallMat("z", D, true), cap = mat("#4b4d4a", 0.9), T = 0.16;
  /** A wall with holes. holes: [from, to, bottom, top] along its length. */
  const wall = (axis, from, len, at, h, m, holes = [], parent = scene) => {
    const put = (a, b, y0, y1) => { if (b - a < 0.01 || y1 - y0 < 0.01) return; const mid = from + (a + b) / 2, y = (y0 + y1) / 2; return axis === "x" ? box3(b - a, y1 - y0, T, m, mid, y, at, parent) : box3(T, y1 - y0, b - a, m, at, y, mid, parent); };
    let x = 0;
    for (const [a, b, y0, y1] of holes) { put(x, a, 0, h); put(a, b, 0, y0); put(a, b, y1, h); x = b; }
    put(x, len, 0, h);
    const c = axis === "x" ? box3(len + T, 0.03, T + 0.01, cap, from + len / 2, h + 0.015, at, parent) : box3(T + 0.01, 0.03, len + T, cap, at, h + 0.015, from + len / 2, parent);
    c.castShadow = false;
  };
  wall("x", 0, W, -T / 2, H, backM, [[4.5, 5.7, 0.9, 2.1], [7.4, 8.2, 1.4, 2.1]]);
  wall("z", 0, D, -T / 2, H, leftM, [[1.2, 2.6, 1.05, 2.1], [4.9, 6.4, 0.5, 2.15]]);
  const LOW = 1.35;
  wall("z", 0, 2.7, 6, LOW, wallMat("z", D));
  wall("x", 6, 3, 2.7, LOW, wallMat("x", W), [[0.35, 1.2, 0, LOW]]);
  steps.push((d) => { wipes.strip.value = S(d, 2, 7); wipes.skim.value = S(d, 25, 33); wipes.coat.value = S(d, 47, 54); });

  // windows: old brown frames, new black ones
  const oldF = mat("#6b4a30", 0.7), newF = mat("#23272a", 0.45), glass = new THREE.MeshStandardMaterial({ color: "#dfeef0", emissive: "#e8f4f2", emissiveIntensity: 0.55, roughness: 0.1 });
  const frame = (axis, a, b, y0, y1, m, cross) => {
    const g = new THREE.Group(), w = b - a, h = y1 - y0, t = 0.06;
    const bar = (l, k, u, v) => box3(axis === "x" ? l : 0.1, k, axis === "x" ? 0.1 : l, m, axis === "x" ? u : 0, v, axis === "x" ? 0 : u, g);
    bar(w, t, 0, h / 2 - t / 2); bar(w, t, 0, -h / 2 + t / 2); bar(t, h, -w / 2 + t / 2, 0); bar(t, h, w / 2 - t / 2, 0); bar(t, h, 0, 0);
    if (cross) bar(w, t, 0, 0);
    const p = box3(axis === "x" ? w - 0.04 : 0.02, h - 0.04, axis === "x" ? 0.02 : w - 0.04, glass, 0, 0, 0, g); p.castShadow = false;
    g.position.set(axis === "x" ? (a + b) / 2 : -T / 2, (y0 + y1) / 2, axis === "x" ? -T / 2 : (a + b) / 2);
    scene.add(g);
    return g;
  };
  const HOLES = [["x", 4.5, 5.7, 0.9, 2.1], ["x", 7.4, 8.2, 1.4, 2.1], ["z", 1.2, 2.6, 1.05, 2.1], ["z", 4.9, 6.4, 0.5, 2.15]];
  const olds = HOLES.map((h) => frame(...h, oldF, true)), news = HOLES.map((h) => frame(...h, newF, false));
  steps.push((d) => { olds.forEach((g) => { g.visible = d < 6; }); news.forEach((g, i) => { const e = out(S(d, 43 + i, 45 + i)); g.visible = e > 0; g.scale.setScalar(0.6 + 0.4 * e); }); });

  /* ---- many small pieces that move by themselves: old tiles, bricks, new tiles ---- */
  const crowd = (n, geo, m, tint) => {
    const mesh = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D(), c = new THREE.Color();
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    if (tint) for (let i = 0; i < n; i++) mesh.setColorAt(i, tint(c, i));
    scene.add(mesh);
    return (put) => { for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(o, i); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); } mesh.instanceMatrix.needsUpdate = true; };
  };
  const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 * k + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const cachedStep = (a, b, f) => { let was = -9; steps.push((d) => { const k = Math.min(b, Math.max(a, d)); if (k !== was) { was = k; f(k); } }); };

  { // the floor that was here
    const k = 0.5, c = W / k, rr = D / k, set = crowd(c * rr, new THREE.BoxGeometry(k - 0.012, 0.03, k - 0.012), mat("#ffffff", 0.6), (q, i) => ((i % c) + Math.floor(i / c)) % 2 ? q.set("#b9a98a") : q.set("#8a7a60"));
    cachedStep(2, 9, (d) => set((o, i) => {
      const x = i % c, z = Math.floor(i / c), t = clamp((S(d, 2.6, 8.6) * 1.25 - (x / c) * 0.5 - (z / rr) * 0.4 - rnd(i) * 0.1) * 6);
      o.position.set((x + 0.5) * k, 0.015 + t * 0.55, (z + 0.5) * k);
      o.rotation.set(t * rnd(i, 2) * 2, t, t * rnd(i, 3) * 2);
      o.scale.setScalar(t >= 1 ? 1e-4 : 1 - t * t * 0.8);
    }));
  }
  { // the wall between the kitchen and the living room comes down
    const X = 4.1, bz = 0.4, by = 0.2, nz = 9, ny = 13, set = crowd(nz * ny, new THREE.BoxGeometry(0.13, by - 0.015, bz - 0.015), mat("#ffffff", 0.95), (q, i) => q.set("#a4553a").multiplyScalar(0.75 + rnd(i, 5) * 0.5));
    const skin = [-0.085, 0.085].map((dx) => box3(0.03, H, nz * bz, mat("#b7a47b", 0.9), X + dx, H / 2, (nz * bz) / 2));
    steps.push((d) => { const h = 1 - soft(S(d, 0.6, 2.4)); skin.forEach((m) => { m.visible = h > 0.01; m.scale.y = Math.max(h, 0.001); m.position.y = (H * h) / 2; }); });
    cachedStep(0, 9, (d) => set((o, i) => {
      const z = i % nz, y = Math.floor(i / nz), hh = (y + 0.5) * by, zz = (z + 0.5) * bz;
      const at = 1.6 + (1 - y / ny) * 3.4 + rnd(i) * 0.8, t = Math.max(0, d - at), fall = Math.min(1, t / 0.5), side = rnd(i, 7) > 0.35 ? 1 : -1;
      const gone = S(d, 6 + rnd(i, 4) * 1.2, 7.2 + rnd(i, 4) * 1.4);
      o.position.set(X + side * fall * (0.25 + rnd(i, 2) * 1.1), Math.max(0.1 + rnd(i, 9) * 0.16, hh - fall * fall * hh), zz + fall * (rnd(i, 3) - 0.5) * 0.9);
      o.rotation.set(fall * rnd(i, 6) * 3, fall * rnd(i, 8) * 3, fall * rnd(i, 11) * 2);
      o.scale.setScalar(gone >= 1 ? 1e-4 : 1 - gone);
    }));
  }
  /** New tiles on a surface. */
  const lay = (kind, w, h, tw, th, rough, a, b, place, shade = 0.08) => {
    const c = Math.ceil(w / tw - 1e-6), rr = Math.ceil(h / th - 1e-6), n = c * rr, geo = new THREE.BoxGeometry(1, 1, 0.02), m = new THREE.MeshStandardMaterial({ map: tex(kind), roughness: rough });
    const cut = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) cut.set([rnd(i, 2), rnd(i, 3), tw / 1.6, th / 1.6], i * 4);
    geo.setAttribute("cut", new THREE.InstancedBufferAttribute(cut, 4));
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 cut;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = uv * cut.zw + cut.xy;"); };
    const set = crowd(n, geo, m, (q, i) => q.setScalar(1 - shade / 2 + rnd(i, 5) * shade));
    cachedStep(a, b, (d) => set((o, i) => {
      const x = i % c, y = Math.floor(i / c), aw = Math.min(tw, w - x * tw), ah = Math.min(th, h - y * th);
      const t = clamp((S(d, a, b) * 1.22 - (y / rr) * 0.62 - (x / c) * 0.38 ) * 5), e = out(t);
      place(o, x * tw + aw / 2, y * th + ah / 2, (1 - e) * 0.9);
      o.rotateX((1 - e) * 0.9);
      const g = t <= 0 ? 1e-4 : Math.min(1, t * 4);
      o.scale.set((aw - 0.012) * g, (ah - 0.012) * g, t <= 0 ? 1e-4 : 1);
    }));
  };
  const flat = (x0, z0) => (o, u, v, up) => { o.position.set(x0 + u, 0.1 + up, z0 + v); o.rotation.set(-Math.PI / 2, 0, 0); };
  lay("travertine", W, D - 2.78, 1, 1, 0.42, 34, 43, flat(0, 2.78), 0.1);
  lay("travertine", 5.92, 2.78, 1, 1, 0.42, 35, 44, flat(0, 0), 0.1);
  lay("terrazzo", 2.9, 2.6, 0.5, 0.5, 0.35, 38, 42, flat(6.08, 0));
  lay("glaze", 2.9, 1.9, 0.12, 0.3, 0.12, 39, 45, (o, u, v, up) => { o.position.set(6.08 + u, 0.1 + v, 0.012 + up); }, 0.5);

  // screed: the grey floor that closes over the pipes
  const screed = box3(W, 0.1, D, mat("#a5a59f", 0.95), W / 2, -0.06, D / 2);
  screed.castShadow = false;
  steps.push((d) => { const e = soft(S(d, 19, 23)); screed.visible = e > 0; screed.position.y = -0.06 + e * 0.095; });

  /* ---- pipes and wires ---- */
  const line = (pts, rad, color, a, b) => {
    const curve = new THREE.CurvePath(), v = pts.map((p) => new THREE.Vector3(...p));
    for (let i = 1; i < v.length; i++) curve.add(new THREE.LineCurve3(v[i - 1], v[i]));
    const geo = new THREE.TubeGeometry(curve, 160, rad, 8), m = new THREE.Mesh(geo, mat(color, 0.4)), n = geo.index.count;
    m.castShadow = true; scene.add(m);
    steps.push((d) => { const k = S(d, a, b); m.visible = k > 0 && d < (rad < 0.025 ? 31 : 34); geo.setDrawRange(0, Math.floor((n * k) / 48) * 48); });
  };
  const RED = "#c43c2c", BLUE = "#2f6db0", GRAY = "#8c9296", GREEN = "#3f8f5a";
  line([[8.7, 0.05, 0.3], [6.4, 0.05, 0.3], [6.4, 0.05, 3.2], [3.6, 0.05, 3.2], [3.6, 0.05, 0.35], [2.2, 0.05, 0.35], [2.2, 0.75, 0.04]], 0.035, RED, 9, 15);
  line([[8.7, 0.05, 0.45], [6.55, 0.05, 0.45], [6.55, 0.05, 3.35], [3.45, 0.05, 3.35], [3.45, 0.05, 0.5], [2.0, 0.05, 0.5], [2.0, 0.75, 0.04]], 0.035, BLUE, 9.6, 15.6);
  line([[8.4, 0.06, 1.7], [7.2, 0.06, 1.7], [7.2, 0.06, 0.8], [6.9, 0.06, 0.8]], 0.06, GRAY, 10, 13);
  line([[8.1, 0.05, 1.2], [8.1, 0.05, 0.12], [8.1, 1.1, 0.04]], 0.03, RED, 12, 14.5);
  line([[0.3, 2.2, 0.03], [3.8, 2.2, 0.03], [3.8, 1.2, 0.03]], 0.022, GREEN, 14, 17.5);
  line([[1.0, 2.2, 0.03], [1.0, 1.2, 0.03]], 0.022, GREEN, 15.5, 16.5);
  line([[3.8, 2.3, 0.03], [6.8, 2.3, 0.03], [6.8, 1.3, 0.03]], 0.022, GREEN, 16, 19);
  line([[0.03, 2.3, 0.3], [0.03, 2.3, 6.8]], 0.022, GREEN, 15, 19);
  for (const z of [0.7, 3.4, 4.4, 6.7]) line([[0.03, 2.3, z], [0.03, 0.4, z]], 0.022, GREEN, 17, 19.5);

  /* ---- a new light wall: studs, green boards, plaster ---- */
  {
    const z = 4.35, len = 3.3, zinc = mat("#c3c8ca", 0.4, { metalness: 0.6 }), board = mat("#5f9a86", 0.9), white = mat("#c9c8c2", 0.92), done = mat("#f2f0ea", 0.9);
    const studs = Array.from({ length: 8 }, (_, i) => box3(0.05, LOW, 0.1, zinc, 0.03 + (i * (len - 0.06)) / 7, LOW / 2, z));
    const skin = [board, white, done].map((m, k) => box3(len, LOW, 0.13 + k * 0.012, m, len / 2, LOW / 2, z));
    const top = box3(len, 0.03, 0.17, cap, len / 2, LOW + 0.015, z);
    steps.push((d) => {
      studs.forEach((s, i) => { const e = out(S(d, 23 + i * 0.25, 24 + i * 0.25)); s.visible = e > 0; s.scale.y = Math.max(e, 0.001); s.position.y = (LOW * e) / 2; });
      [[25.5, 28.5], [29, 33], [48, 53]].forEach(([a, b], k) => { const e = S(d, a, b), m = skin[k]; m.visible = e > 0; m.scale.x = Math.max(e, 0.001); m.position.x = (len * e) / 2; });
      top.visible = d > 28.5;
    });
  }

  /* ---- things that are brought in. Each one comes down softly into its place ---- */
  const bring = (a, make, gone = 99) => {
    const g = new THREE.Group(); make(g); scene.add(g);
    steps.push((d) => { const t = S(d, a, a + 1.3), e = out(t), q = S(d, gone, gone + 1); g.visible = t > 0 && q < 1; g.position.y = 0.11 + (1 - e) * 1.1 - q * 0.4; g.scale.setScalar((0.7 + 0.3 * e) * (1 - q * 0.6)); });
    return g;
  };
  const steel = mat("#b9bdbf", 0.35, { metalness: 0.7 }), oak = mat("#a97c4f", 0.6), stone = mat("#ecebe6", 0.3), ink = mat("#2a2d2e", 0.5), green = mat("#2f5a4c", 0.65), brickM = mat("#a8452c", 0.75), linen = mat("#ddd6c8", 0.95), white = mat("#f4f3ef", 0.25);

  // before: a tired little kitchen, a bath, a cupboard
  const before = new THREE.Group(); scene.add(before);
  { const cream = mat("#cdb98c", 0.7), brown = mat("#6b4a30", 0.8);
    box3(2.3, 0.85, 0.55, cream, 1.9, 0.45, 0.3, before); box3(2.36, 0.05, 0.6, brown, 1.9, 0.9, 0.31, before); box3(1.7, 0.55, 0.32, cream, 1.6, 1.75, 0.17, before);
    box3(0.6, 1.5, 0.6, mat("#e2ddd0", 0.5), 3.5, 0.78, 0.36, before); box3(1.5, 0.5, 0.7, mat("#d9cfba", 0.4), 8.15, 0.28, 0.45, before); box3(1.6, 0.7, 0.75, mat("#8c5a48", 0.95), 6.6, 0.38, 5.4, before); box3(0.5, 1.6, 1.4, brown, 0.35, 0.82, 5.6, before); }
  steps.push((d) => { const q = S(d, 0.3, 2.2); before.visible = q < 1; before.position.y = -q * 1.7; });

  // the site: bags, ladder, buckets
  bring(3, (g) => { const bag = mat("#c9c4b4", 0.95); [[6.7, 5.9], [7.15, 6.2], [6.95, 5.4], [7.5, 5.7], [7.05, 5.8, 0.42]].forEach(([x, z, y = 0], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 12), bag); m.scale.set(1.15, 0.85, 0.95); m.rotation.y = i; m.position.set(x, 0.18 + y, z); m.castShadow = true; g.add(m); }); }, 8);
  bring(12, (g) => { [-0.28, 0.28].forEach((x) => { const a = box3(0.05, 1.9, 0.07, steel, x, 0.92, 0.28, g); a.rotation.x = -0.28; const b = box3(0.05, 1.9, 0.07, steel, x, 0.92, -0.28, g); b.rotation.x = 0.28; }); for (let i = 0; i < 6; i++) box3(0.56, 0.03, 0.09, i === 5 ? brickM : steel, 0, 0.28 + i * 0.29, 0.47 - i * 0.082, g); g.children.forEach((c) => { c.position.x += 4.9; c.position.z += 1.4; }); }, 53);
  bring(24, (g) => { [[2.1, 5.4], [2.5, 5.6]].forEach(([x, z]) => cyl(0.17, 0.14, 0.3, stone, x, 0.15, z, g)); box3(0.9, 0.24, 0.5, mat("#b4aa94", 0.95), 5.2, 0.12, 4.6, g); box3(0.9, 0.2, 0.5, mat("#c0b7a2", 0.95), 5.25, 0.34, 4.62, g); }, 46);
  bring(47, (g) => { [[5.6, 4.9, green], [6, 5.1, white]].forEach(([x, z, m]) => { cyl(0.18, 0.16, 0.32, steel, x, 0.16, z, g); cyl(0.16, 0.16, 0.02, m, x, 0.32, z, g); }); }, 54);

  // kitchen
  bring(55, (g) => { box3(2.9, 0.86, 0.6, green, 1.6, 0.46, 0.33, g); for (let i = 1; i < 5; i++) box3(0.012, 0.74, 0.01, ink, 0.15 + i * 0.58, 0.48, 0.636, g); box3(2.9, 0.08, 0.56, ink, 1.6, 0.04, 0.32, g); });
  bring(56.5, (g) => { box3(0.72, 2.15, 0.64, green, 3.45, 1.08, 0.35, g); box3(0.56, 0.5, 0.02, ink, 3.45, 1.1, 0.68, g); });
  bring(58, (g) => { box3(2.94, 0.05, 0.64, stone, 1.6, 0.92, 0.35, g); box3(2.9, 0.5, 0.02, stone, 1.6, 1.18, 0.02, g); box3(0.62, 0.02, 0.4, steel, 2.1, 0.945, 0.36, g); cyl(0.014, 0.014, 0.3, ink, 2.1, 1.08, 0.14, g); box3(0.02, 0.02, 0.2, ink, 2.1, 1.23, 0.23, g); box3(0.6, 0.01, 0.46, ink, 0.85, 0.95, 0.35, g); });
  bring(59, (g) => { box3(1.1, 0.04, 0.3, oak, 0.9, 1.62, 0.17, g); [0.55, 0.8, 1.05].forEach((x, i) => cyl(0.05, 0.04, 0.14, [brickM, white, linen][i], x, 1.71, 0.17, g)); });
  bring(60, (g) => { box3(1.9, 0.86, 0.8, oak, 2.1, 0.44, 2.15, g); box3(2.1, 0.05, 0.95, stone, 2.1, 0.9, 2.15, g); });
  bring(66, (g) => { [1.5, 2.1, 2.7].forEach((x) => { cyl(0.17, 0.17, 0.05, brickM, x, 0.64, 2.95, g); cyl(0.015, 0.015, 0.62, ink, x, 0.32, 2.95, g); cyl(0.15, 0.15, 0.02, ink, x, 0.02, 2.95, g); }); });
  // bathroom
  bring(57, (g) => { box3(1.6, 0.52, 0.74, white, 8.12, 0.27, 0.47, g); const w = box3(1.42, 0.02, 0.56, mat("#a9c3c2", 0.08), 8.12, 0.522, 0.47, g); w.castShadow = false; cyl(0.016, 0.016, 0.5, ink, 7.36, 0.75, 0.3, g); });
  bring(58.5, (g) => { box3(0.9, 0.42, 0.46, oak, 6.72, 0.58, 0.28, g); box3(0.94, 0.05, 0.5, stone, 6.72, 0.81, 0.29, g); cyl(0.2, 0.15, 0.12, white, 6.72, 0.9, 0.3, g); const m = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), mat("#dfe7e6", 0.05, { metalness: 0.9 })); m.position.set(6.72, 1.42, 0.06); g.add(m); });
  bring(59.5, (g) => { box3(0.36, 0.36, 0.52, white, 8.6, 0.3, 1.75, g); box3(0.14, 0.9, 0.5, white, 8.9, 0.45, 1.75, g); });
  // living
  bring(67, (g) => { box3(3.3, 0.02, 2.4, linen, 6.6, 0.01, 5.1, g).castShadow = false; });
  bring(67.4, (g) => { const s = green; box3(0.95, 0.38, 2.5, s, 8.3, 0.26, 5.1, g); box3(0.24, 0.72, 2.5, s, 8.72, 0.42, 5.1, g); box3(0.95, 0.52, 0.22, s, 8.3, 0.32, 3.9, g); box3(0.95, 0.52, 0.22, s, 8.3, 0.32, 6.3, g); const c = box3(0.16, 0.4, 0.42, brickM, 8.45, 0.64, 4.35, g); c.rotation.z = -0.25; const c2 = box3(0.16, 0.4, 0.42, linen, 8.45, 0.64, 5.8, g); c2.rotation.z = -0.25; });
  bring(67.8, (g) => { cyl(0.5, 0.5, 0.05, oak, 6.7, 0.36, 5.1, g); cyl(0.05, 0.05, 0.34, ink, 6.7, 0.18, 5.1, g); cyl(0.28, 0.28, 0.02, ink, 6.7, 0.02, 5.1, g); });
  bring(68, (g) => { cyl(0.2, 0.15, 0.36, brickM, 5.0, 0.18, 0.5, g); const leaf = mat("#3f6b3a", 0.8); for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), leaf); m.scale.set(0.42, 1.5, 0.16); m.position.set(5.0 + Math.cos(i * 2.4) * 0.17, 0.72 + rnd(i) * 0.3, 0.5 + Math.sin(i * 2.4) * 0.17); m.rotation.set(Math.sin(i * 2.4) * 0.5, i * 2.4, -Math.cos(i * 2.4) * 0.5); m.castShadow = true; g.add(m); } });
  // bedroom
  bring(68.2, (g) => { box3(1.7, 0.26, 2.05, oak, 1.3, 0.15, 5.75, g); box3(1.62, 0.2, 1.98, white, 1.3, 0.38, 5.75, g); box3(1.66, 0.08, 1.35, green, 1.3, 0.48, 6.08, g); [0.9, 1.7].forEach((x) => box3(0.62, 0.13, 0.4, linen, x, 0.53, 5.0, g)); });
  const bulb = new THREE.MeshStandardMaterial({ color: "#fff3d8", emissive: "#ffcf87", emissiveIntensity: 0 });
  bring(61, (g) => { [1.6, 2.6].forEach((x) => { cyl(0.006, 0.006, 0.7, ink, x, 2.05, 2.15, g); const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), bulb); m.position.set(x, 1.66, 2.15); g.add(m); }); });
  const lamp = new THREE.PointLight("#ffc98a", 0, 6, 1.8); lamp.position.set(2.1, 1.6, 2.3); scene.add(lamp);
  steps.push((d) => { const e = S(d, 62, 70); bulb.emissiveIntensity = e * 2.4; lamp.intensity = e * 5; sun.intensity = 2.35 + e * 0.75; });

  /* ---- colours of the page also colour the flat ---- */
  const tint = () => { const g = css("--green"), b = css("--brick"); if (g) { accC.value.set(g); green.color.set(g); } if (b) brickM.color.set(b); wake(); };
  new MutationObserver(tint).observe(document.documentElement, { attributeFilter: ["data-colors"] });

  let raf = 0, busy = 0, px = 0, sx = 0;
  const shot = () => {
    raf = 0;
    sx += (px - sx) * 0.07;
    const tall = cam.aspect < 1.15, a = 0.66 + sx * 0.5 + (st.d / LAST - 0.5) * 0.2, far = tall ? 25.5 + (1.15 - cam.aspect) * 13 : 25.5;
    const at = new THREE.Vector3(4.5, 0.35, 3.35);
    cam.position.set(at.x + Math.sin(a) * far * 0.77, at.y + far * 0.62, at.z + Math.cos(a) * far * 0.77);
    cam.lookAt(at);
    r.render(scene, cam);
    if (Math.abs(px - sx) > 0.002 || --busy > 0) raf = requestAnimationFrame(shot);
  };
  function wake() { busy = 3; raf ||= requestAnimationFrame(shot); }
  scene3d = (d) => { steps.forEach((f) => f(d)); wake(); };
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w) return; cam.aspect = w / h; cam.updateProjectionMatrix(); r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.setSize(w, h, false); wake(); };
  new ResizeObserver(size).observe(box);
  if (moving) {
    box.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const b = box.getBoundingClientRect(); px = (e.clientX - b.left) / b.width - 0.5; wake(); });
    box.addEventListener("pointerleave", () => { px = 0; wake(); });
  }
  size(); tint(); scene3d(st.d);
  box.dataset.live = "";
  // ready-made stills are taken with this
  (window as any).__day = (d: number) => { halt(); st.d = d; paint(); label(); shot(); };
  if (moving) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); if (st.d === 0) to(LAST, 18, "none"); } }, { threshold: 0.45 }).observe(box);
}
