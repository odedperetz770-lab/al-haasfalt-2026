// @ts-nocheck -- three ships without types here, like demo3d.ts.
/**
 * The table where the client's site is built (28.12.2026): a laptop and a phone on a slab of asphalt.
 * The screens show his own answers; each step paints one more road marking and moves the camera to what changed.
 * It renders only while something moves. No WebGL: the same drawing, flat. Reduced motion: no travel, no wipes.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { loadSkin, SitePainter, type Look } from "../lib/site-orders/paint-site";

export type Shot = "all" | "name" | "band" | "phone" | "hero" | "bar" | "turn";
export interface Studio {
  look(l: Partial<Look>): void;
  shot(s: Shot): void;
  marks(done: number): void;
  /** Hangs the client's own picture on both screens. */
  photo(img: HTMLImageElement): void;
}
const EMPTY: Look = { name: "", headline: "", what: "", reach: "", place: "", goal: "", special: "", reviews: false, domain: "", style: "", mode: "full" };
// camera position, what it looks at
const SHOTS = {
  all: [[1.9, 2.9, 7.6], [0.3, 0.86, 0.2]],
  name: [[0.9, 2.1, 5.9], [0.0, 1.12, 0]],
  band: [[-1.1, 1.75, 5.2], [-0.2, 0.92, 0]],
  phone: [[3.3, 1.7, 4.4], [1.35, 0.9, 0.7]],
  hero: [[-2.0, 2.1, 5.4], [-0.35, 1.12, 0]],
  bar: [[0.1, 2.3, 4.3], [-0.35, 1.78, -0.3]],
  turn: [[-2.9, 2.4, 6.7], [0.1, 1.0, 0]],
};

export function mountStudio(host: HTMLElement): Studio {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const desk = new SitePainter(make(1600, 1010), false, still);
  const phone = new SitePainter(make(560, 1180), true, still);
  let look: Look = { ...EMPTY };
  let dirty = true;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {}
  if (!renderer) {
    host.append(desk.canvas);
    host.classList.add("is-flat");
    const flat = () => desk.paint(look, performance.now()) && requestAnimationFrame(flat);
    loadSkin("").then(flat);
    return { look: (l) => { look = { ...look, ...l }; loadSkin(look.style).then(flat); }, shot() {}, marks() {}, photo(img) { desk.own = img; flat(); } };
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const sun = new THREE.DirectionalLight("#fff1dc", 4.6);
  sun.position.set(-5.5, 6.2, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 20 });
  scene.add(sun);

  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const front = new THREE.DirectionalLight("#e9efe2", 0.9);
  front.position.set(3, 3, 7);
  scene.add(front);

  /* asphalt: stones of different greys set in dark binder, and the same drawing as the bump */
  const tar = make(1024, 1024), bump = make(1024, 1024);
  {
    const a = tar.getContext("2d"), b = bump.getContext("2d");
    let n = 11;
    const r = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    a.fillStyle = "#34332f"; a.fillRect(0, 0, 1024, 1024);
    b.fillStyle = "#303030"; b.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 42000; i++) {
      const x = r() * 1024, y = r() * 1024, q = 1 + r() * r() * 3.6, g = 44 + r() * r() * 66;
      a.fillStyle = `rgb(${g + 3},${g + 1},${g - 3})`;
      const h = 90 + r() * 165;
      b.fillStyle = `rgb(${h},${h},${h})`;
      for (const c of [a, b]) { c.beginPath(); c.ellipse(x, y, q, q * (0.55 + r() * 0.0 + 0.25), i, 0, 7); c.fill(); }
    }
  }
  const tex = (c, repeat) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
    return t;
  };
  const tarMap = tex(tar, 2);
  tarMap.colorSpace = THREE.SRGBColorSpace;
  const road = std("#ffffff", 0.95, 0, { map: tarMap, bumpMap: tex(bump, 2), bumpScale: 3 });
  const slab = add(scene, new RoundedBoxGeometry(6.2, 0.42, 4.3, 3, 0.05), road, 0.15, -0.21, 0.35);
  slab.castShadow = false;
  add(scene, new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }), 0, -0.43, 0).rotation.x = -Math.PI / 2;

  /* seven road markings along the front: the progress */
  const paint = std("#f4f2ea", 0.8, 0, { bumpMap: tex(bump, 0.6), bumpScale: 1.2 });
  const dashes = Array.from({ length: 7 }, (_, i) => {
    // RTL: the first one is on the right
    const d = add(scene, new THREE.BoxGeometry(0.56, 0.012, 0.13), paint, 2.63 - i * 0.83, 0.004, 2.08);
    d.castShadow = false;
    d.geometry.translate(-0.28, 0, 0);
    d.position.x += 0.28;
    d.scale.x = 0.0001;
    d.visible = false;
    return { d, k: 0, to: 0 };
  });

  /* laptop */
  const alu = std("#c9c6be", 0.3, 0.9);
  const dark = new THREE.MeshBasicMaterial({ color: "#121211" });
  const laptop = new THREE.Group();
  laptop.position.set(-0.45, 0.01, 0);
  laptop.rotation.y = 0.1;
  scene.add(laptop);
  add(laptop, new RoundedBoxGeometry(3.4, 0.1, 2.25, 4, 0.045), alu, 0, 0.06, 0.55);
  add(laptop, new THREE.BoxGeometry(3.02, 0.004, 0.98), std("#2a2a28", 0.8), 0, 0.111, 0.16).castShadow = false;
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.185, 0.03, 0.15, 2, 0.012), std("#1c1c1b", 0.6), 75);
  const at = new THREE.Object3D();
  for (let i = 0; i < 75; i++) { at.position.set(-1.4 + (i % 15) * 0.2, 0.122, -0.2 + Math.floor(i / 15) * 0.178); at.updateMatrix(); keys.setMatrixAt(i, at.matrix); }
  keys.castShadow = false;
  laptop.add(keys);
  add(laptop, new RoundedBoxGeometry(1.15, 0.006, 0.7, 2, 0.003), std("#aaa8a2", 0.28, 0.7), 0, 0.111, 1.16).castShadow = false;
  const lid = new THREE.Group();
  lid.position.set(0, 0.1, -0.56);
  laptop.add(lid);
  add(lid, new RoundedBoxGeometry(3.4, 2.24, 0.07, 4, 0.034), alu, 0, 1.12, -0.02);
  add(lid, new RoundedBoxGeometry(3.34, 2.18, 0.01, 3, 0.005), dark, 0, 1.12, 0.017).castShadow = false;
  const screen = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  const deskT = screen(desk.canvas), phoneT = screen(phone.canvas);
  // The picture breathes inside its frame: a slow zoom and drift done while sampling, so nothing is redrawn.
  const lit = (map) => {
    const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    m.userData.u = { soRect: { value: new THREE.Vector4() }, soTime: { value: 0 }, soSoft: { value: 0 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, m.userData.u);
      sh.fragmentShader = "uniform vec4 soRect; uniform float soTime; uniform float soSoft;\n" + sh.fragmentShader.replace("#include <map_fragment>", `
        vec2 soUv = vMapUv;
        if (soRect.z > 0.0 && soUv.x > soRect.x && soUv.x < soRect.z && soUv.y > soRect.y && soUv.y < soRect.w) {
          vec2 c = 0.5 * (soRect.xy + soRect.zw), h = 0.5 * (soRect.zw - soRect.xy);
          float start = smoothstep(0.0, 3.0, soTime);
          float z = start * (0.09 + 0.05 * sin(soTime * 0.33 - 1.5));
          vec2 pan = h * z * 0.85 * vec2(sin(soTime * 0.27), cos(soTime * 0.21));
          vec2 moved = c + (soUv - c) * (1.0 - z) + pan;
          float edge = soSoft > 0.5 ? 1.0 - smoothstep(soRect.z - 0.22, soRect.z, soUv.x) : 1.0;
          float low = soSoft > 1.5 ? smoothstep(soRect.y, soRect.y + 0.12, soUv.y) : 1.0;
          soUv = mix(soUv, moved, edge * low);
        }
        diffuseColor *= texture2D(map, soUv);`);
    };
    return m;
  };
  const s1 = add(lid, new THREE.PlaneGeometry(3.2, 2.02), lit(deskT), 0, 1.13, 0.0235);
  s1.castShadow = s1.receiveShadow = false;

  /* phone, leaning on a block of olive stone */
  const mobile = new THREE.Group();
  mobile.position.set(1.98, 0.02, 1.12);
  mobile.rotation.set(-0.2, -0.3, 0, "YXZ");
  scene.add(mobile);
  add(mobile, new RoundedBoxGeometry(0.86, 1.76, 0.085, 6, 0.042), std("#2a2a28", 0.3, 0.7), 0, 0.88, 0);
  const round = (w, h, r) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ShapeGeometry(s, 10);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    return g;
  };
  const s2 = add(mobile, round(0.79, 1.665, 0.075), lit(phoneT), 0, 0.88, 0.0435);
  s2.castShadow = s2.receiveShadow = false;
  const stone = add(scene, new RoundedBoxGeometry(0.95, 0.62, 0.42, 3, 0.03), std("#5d6349", 0.95, 0, { bumpMap: tex(bump, 1), bumpScale: 0.7 }), 2.12, 0.31, 0.72);
  stone.rotation.y = -0.3;

  const frames = [[desk, s1.material.userData.u], [phone, s2.material.userData.u]];
  let drift = 0, paused = still;
  renderer.shadowMap.autoUpdate = false;

  /* motion */
  const pos = new THREE.Vector3(...SHOTS.all[0]), aim = new THREE.Vector3(...SHOTS.all[1]);
  const toPos = pos.clone(), toAim = aim.clone();
  let open = still ? 1 : 0, raf = 0, last = 0, mx = 0, my = 0, sx = 0, sy = 0, visible = true, narrow = 1, shadow = true;
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const f = still ? 1 : 1 - Math.exp(-dt * 3.6);
    let moving = false;
    if (open < 1) { open = Math.min(1, open + dt / 1.5); moving = true; }
    lid.rotation.x = (1 - ease(open)) * 1.95 - ease(open) * 0.27;
    pos.lerp(toPos, f); aim.lerp(toAim, f);
    sx += (mx - sx) * f; sy += (my - sy) * f;
    moving ||= pos.distanceTo(toPos) > 0.002 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.002;
    for (const q of dashes) if (q.k !== q.to) {
      q.k = still ? q.to : q.to > q.k ? Math.min(q.to, q.k + dt * 1.8) : Math.max(q.to, q.k - dt * 3);
      q.d.scale.x = Math.max(0.0001, ease(q.k));
      q.d.visible = q.k > 0;
      moving = true;
    }
    if (dirty) {
      const a = desk.paint(look, now), b = phone.paint(look, now);
      deskT.needsUpdate = phoneT.needsUpdate = true;
      dirty = a || b;
      for (const [p, u] of frames) {
        u.soRect.value.set(...(p.photoRect ?? [0, 0, 0, 0]));
        u.soSoft.value = p.soft ? (p.phone ? 0 : 1) : 0;
      }
      moving = true;
    }
    if (!paused) {
      drift += dt;
      for (const [, u] of frames) u.soTime.value = drift;
    }
    if (shadow || open < 1) renderer.shadowMap.needsUpdate = true;
    shadow = open < 1;
    camera.position.copy(aim).add(pos.clone().sub(aim).multiplyScalar(narrow));
    camera.position.x += sx * 0.55; camera.position.y += sy * 0.3;
    camera.lookAt(aim);
    renderer.render(scene, camera);
    if (moving || (!paused && desk.photoRect)) wake();
  };
  const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = Math.max(1, 1.4 / camera.aspect);
    camera.updateProjectionMatrix();
    last = performance.now();
    wake();
  };
  host.append(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); wake(); }).observe(host);
  document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });
  if (!still) addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (0.5 - e.clientY / innerHeight) * 2; wake(); }, { passive: true });
  if (!still) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "so-pause";
    b.textContent = "לעצור תנועה";
    b.addEventListener("click", () => {
      paused = !paused;
      b.textContent = paused ? "להפעיל תנועה" : "לעצור תנועה";
      host.closest(".so")?.classList.toggle("is-paused", paused);
      last = performance.now();
      wake();
    });
    host.append(b);
  }
  size();
  const redraw = () => { dirty = true; last = performance.now(); wake(); };
  loadSkin("").then(redraw);
  return {
    look(l) {
      const style = look.style;
      look = { ...look, ...l };
      if (look.style !== style) loadSkin(look.style).then(redraw);
      else redraw();
    },
    photo(img) {
      desk.own = phone.own = img;
      redraw();
    },
    shot(s) {
      toPos.set(...SHOTS[s][0]); toAim.set(...SHOTS[s][1]);
      last = performance.now();
      wake();
    },
    marks(done) {
      dashes.forEach((q, i) => (q.to = i < done ? 1 : 0));
      last = performance.now();
      wake();
    },
  };
}
