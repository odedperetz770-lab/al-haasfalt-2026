// @ts-nocheck -- three ships without types here, like site-studio.ts.
/** "אבן ומים": a small bathroom that the visitor tiles himself. Every tile is a real piece that comes in and lies down. */
import { gsap } from "gsap";
import { cinema } from "./demo-film";

/** How many tiles, and a plan of how they lie: whole ones, and the ones that are cut at the wall. */
const count = (moving: boolean) => {
  const box = document.querySelector<HTMLFormElement>("[data-count]")!, plan = document.querySelector<HTMLCanvasElement>("[data-plan]")!, c = plan.getContext("2d")!;
  const stone = Object.assign(new Image(), { src: "/images/demo-tiles/travertine.webp" });
  const st = { w: 3.2, l: 4.3, t: moving ? 0 : 1 };
  let tw = 0.6, th = 0.6;
  const out = (k: string, v: string | number) => { box.querySelector(`[data-${k}]`)!.textContent = String(v); };
  const draw = () => {
    const d = Math.min(devicePixelRatio || 1, 2), W = plan.clientWidth, H = plan.clientHeight;
    if (plan.width !== Math.round(W * d)) { plan.width = Math.round(W * d); plan.height = Math.round(H * d); }
    const css = getComputedStyle(box.closest(".page")!), metal = css.getPropertyValue("--metal"), chalk = css.getPropertyValue("--chalk");
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, W, H);
    const k = Math.min((W - 130) / st.w, (H - 190) / st.l), x0 = (W - st.w * k) / 2, y0 = (H - 30 - st.l * k) / 2;
    const cols = Math.ceil(st.w / tw - 1e-6), rows = Math.ceil(st.l / th - 1e-6), n = cols * rows, gap = Math.max(1, Math.min(3, 0.012 * k));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = Math.min(1, Math.max(0, st.t * 1.5 - ((j * cols + i) / n) * 0.5 * 1)), a = Math.min(tw, st.w - i * tw), b = Math.min(th, st.l - j * th);
      if (x <= 0) continue;
      const whole = a > tw - 1e-6 && b > th - 1e-6, e = 1 - (1 - x) ** 3, px = x0 + i * tw * k, py = y0 + j * th * k - (1 - e) * 26;
      c.globalAlpha = e;
      if (whole && stone.naturalWidth) c.drawImage(stone, (i * 97 + j * 61) % 500, (i * 53 + j * 131) % 500, 260, 260 * (th / tw), px, py, a * k - gap, b * k - gap);
      else { c.fillStyle = metal; c.fillRect(px, py, a * k - gap, b * k - gap); }
    }
    c.globalAlpha = 1;
    c.strokeStyle = c.fillStyle = chalk;
    c.lineWidth = 5;
    c.strokeRect(x0 - 5, y0 - 5, st.w * k + 10 - gap, st.l * k + 10 - gap);
    c.font = '700 21px Assistant, sans-serif';
    c.textAlign = "center";
    c.fillText(`${st.w.toFixed(1)} מ׳`, W / 2, y0 - 22);
    c.save(); c.translate(x0 - 26, H / 2 - 15); c.rotate(-Math.PI / 2); c.fillText(`${st.l.toFixed(1)} מ׳`, 0, 0); c.restore();
  };
  const read = (lay = false) => {
    const f = new FormData(box), [w, l] = ["w", "l"].map((k) => Math.min(12, Math.max(0.5, Number(f.get(k)) || 0.5)));
    [tw, th] = String(f.get("size")).split("x").map((x) => Number(x) / 100);
    const cols = Math.ceil(w / tw - 1e-6), rows = Math.ceil(l / th - 1e-6), whole = Math.floor(w / tw + 1e-6) * Math.floor(l / th + 1e-6);
    out("buy", (w * l * 1.1).toFixed(1)); out("whole", whole); out("cut", cols * rows - whole);
    if (!moving) { Object.assign(st, { w, l, t: 1 }); return draw(); }
    gsap.to(st, { w, l, duration: 0.5, ease: "power3.out", onUpdate: draw, overwrite: "auto" });
    if (lay) gsap.fromTo(st, { t: 0 }, { t: 1, duration: 1.6, ease: "none", onUpdate: draw });
  };
  box.addEventListener("input", (e) => read((e.target as HTMLInputElement).name === "size"));
  box.addEventListener("submit", (e) => e.preventDefault());
  stone.onload = draw;
  addEventListener("resize", draw);
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["data-colors"] });
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); read(true); } }, { threshold: 0.3 }).observe(plan);
  read();
};

export async function start() {
  const moving = cinema();
  count(moving);
  const box = document.querySelector<HTMLElement>("[data-room]")!;
  await new Promise<void>((go) => new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { rootMargin: "60% 0px" }).observe(box));
  let THREE;
  try { THREE = await import("three"); } catch { return; }
  const canvas = box.querySelector("canvas")!;
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { return; }
  const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2b2f30");
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture;
  scene.environmentIntensity = 0.42;
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 40);

  // light comes from a window on the left, out of the frame
  const sun = new THREE.DirectionalLight("#ffe9cc", 3.1);
  sun.position.set(-3.4, 4.6, 3.6);
  sun.target.position.set(0.6, 0.4, -0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 });
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);

  const base = new THREE.MeshStandardMaterial({ color: "#8d897f", roughness: 1 });
  const W = 4.8, H = 3, D = 3.6; // metres
  const plate = (w, h, x, y, z, rx, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), base);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true;
    scene.add(m);
  };
  plate(W, D, 0, 0, 0, -Math.PI / 2, 0);
  plate(W, H, 0, H / 2, -D / 2, 0, 0);
  plate(D, H, W / 2, H / 2, 0, 0, -Math.PI / 2);

  const loader = new THREE.TextureLoader();
  const maps = new Map();
  const map = (n) => {
    if (!maps.has(n)) {
      const t = loader.load(`/images/demo-tiles/${n}.webp`);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      maps.set(n, t);
    }
    return maps.get(n);
  };
  // size of one tile in metres, and how shiny it is
  const KIND = {
    terrazzo: { w: 0.6, h: 0.6, rough: 0.34 }, travertine: { w: 1.2, h: 0.6, rough: 0.5 }, wood: { w: 0.2, h: 1.2, rough: 0.55 },
    white: { w: 1.2, h: 0.6, rough: 0.14 }, dark: { w: 1.2, h: 0.6, rough: 0.12 }, glaze: { w: 0.1, h: 0.3, rough: 0.09 },
  };
  /** Lays one surface. place(u, v) turns metres on the surface into the room. */
  const lay = (kind, w, h, put, delay, group) => {
    const k = KIND[kind], cols = Math.ceil(w / k.w - 1e-6), rows = Math.ceil(h / k.h - 1e-6), n = cols * rows, gap = 0.006;
    const geo = new THREE.BoxGeometry(1, 1, 0.012);
    const mat = new THREE.MeshStandardMaterial({ map: map(kind), roughness: k.rough, metalness: 0 });
    // every tile shows its own part of the stone
    const cut = new Float32Array(n * 4);
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
    const spots = [], tint = new THREE.Color();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const id = j * cols + i, a = Math.min(k.w, w - i * k.w), b = Math.min(k.h, h - j * k.h);
      spots.push({ u: i * k.w + a / 2, v: j * k.h + b / 2, a: a - gap, b: b - gap, at: (i / cols) * 0.55 + (j / rows) * 0.45, spin: Math.random() - 0.5 });
      const s = kind === "wood" ? 0.8 : 1.6;
      cut.set([Math.random(), Math.random(), (a / s), (b / s)], id * 4);
      const l = kind === "glaze" ? 0.62 + Math.random() * 0.75 : 0.94 + Math.random() * 0.1;
      mesh.setColorAt(id, tint.setRGB(l, l, l * (kind === "glaze" ? 0.94 : 1)));
    }
    geo.setAttribute("cut", new THREE.InstancedBufferAttribute(cut, 4));
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 cut;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = uv * cut.zw + cut.xy;");
    };
    const o = new THREE.Object3D(), st = { t: moving ? 0 : 1 };
    const paint = () => {
      spots.forEach((s, id) => {
        const x = Math.min(1, Math.max(0, st.t * 1.6 - s.at * 0.6)), e = 1 - (1 - x) ** 3;
        put(o, s.u, s.v, (1 - e) * 0.7);
        o.rotateX((1 - e) * 1.4); o.rotateZ((1 - e) * s.spin * 1.6);
        const g = x === 0 ? 0 : Math.min(1, x * 5);
        o.scale.set(s.a * g || 1e-4, s.b * g || 1e-4, 1);
        o.updateMatrix(); mesh.setMatrixAt(id, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      wake();
    };
    group.add(mesh);
    paint();
    if (moving) gsap.to(st, { t: 1, duration: kind === "glaze" ? 2.1 : 1.7, delay, ease: "none", onUpdate: paint });
    return mesh;
  };
  const drop = (g) => { scene.remove(g); g.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); m.dispose(); }); };
  let floor, wall;
  const setFloor = (k) => {
    const old = floor, g = new THREE.Group();
    floor = g; scene.add(g);
    lay(k, W, D, (o, u, v, up) => { o.position.set(u - W / 2, 0.008 + up, D / 2 - v); o.rotation.set(-Math.PI / 2, 0, 0); }, 0, g);
    if (old) { old.position.y = -0.006; gsap.delayedCall(moving ? 1.75 : 0, () => { drop(old); wake(); }); }
  };
  const setWall = (k) => {
    const old = wall, g = new THREE.Group();
    wall = g; scene.add(g);
    lay(k, W, H, (o, u, v, up) => { o.position.set(u - W / 2, v, -D / 2 + 0.008 + up); o.rotation.set(0, 0, 0); }, 0, g);
    lay(k, D, H, (o, u, v, up) => { o.position.set(W / 2 - 0.008 - up, v, -D / 2 + u); o.rotation.set(0, -Math.PI / 2, 0); }, moving ? 0.35 : 0, g);
    if (old) { old.children.forEach((m, i) => { if (i) m.position.x = 0.006; else m.position.z = -0.006; }); gsap.delayedCall(moving ? 2.5 : 0, () => { drop(old); wake(); }); }
  };

  /* the bath: an oval that opens upwards */
  const shell = (list) => { const g = new THREE.LatheGeometry(list.map(([x, y]) => new THREE.Vector2(x, y)), 72); g.computeVertexNormals(); return g; };
  const enamel = new THREE.MeshStandardMaterial({ color: "#f4f2ec", roughness: 0.16, side: THREE.DoubleSide });
  const tub = new THREE.Mesh(shell([[0, 0.02], [0.27, 0.02], [0.3, 0.05], [0.33, 0.14], [0.385, 0.34], [0.43, 0.52], [0.45, 0.585], [0.443, 0.6], [0.425, 0.597], [0.4, 0.53], [0.35, 0.33], [0.29, 0.17], [0.2, 0.12], [0, 0.11]]), enamel);
  tub.scale.set(2.02, 1, 1.02);
  tub.position.set(0.55, 0, -0.62);
  tub.castShadow = tub.receiveShadow = true;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.385, 64), new THREE.MeshPhysicalMaterial({ color: "#9fb9b8", roughness: 0.04, transparent: true, opacity: 0.72 }));
  water.rotation.x = -Math.PI / 2;
  water.scale.set(2.02, 1.02, 1);
  water.position.set(0.55, 0.47, -0.62);
  scene.add(tub, water);

  /* the tap */
  const metal = new THREE.MeshStandardMaterial({ color: "#b98a4e", metalness: 1, roughness: 0.26 });
  const METAL = { brass: ["#b98a4e", 0.26], black: ["#1b1b1b", 0.5], chrome: ["#dfe3e4", 0.08] };
  const tap = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.6, 0], [0, 1.02, 0], [0.035, 1.12, 0], [0.13, 1.17, 0], [0.225, 1.12, 0], [0.26, 1.02, 0], [0.26, 0.96, 0]].map((p) => new THREE.Vector3(...p)));
  const cyl = (a, b, h, x, y, z, rz = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 28), metal); m.position.set(x, y, z); m.rotation.z = rz; return m; };
  tap.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.021, 18), metal), cyl(0.07, 0.075, 0.02, 0, 0.02, 0), cyl(0.036, 0.036, 0.13, 0, 0.72, 0), cyl(0.017, 0.017, 0.14, -0.06, 0.73, 0.0, Math.PI / 2), cyl(0.012, 0.012, 0.13, -0.13, 0.78, 0));
  tap.traverse((m) => { m.castShadow = true; });
  tap.position.set(-0.56, 0, -0.62);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.0065, 0.49, 14), new THREE.MeshPhysicalMaterial({ color: "#e9f3f3", roughness: 0.05, transparent: true, opacity: 0.55 }));
  jet.position.set(0.26, 0.715, 0);
  tap.add(jet);
  scene.add(tap);
  // a stool and a towel, so that the size is felt
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.42, 40), new THREE.MeshStandardMaterial({ color: "#6d4b30", roughness: 0.6 }));
  stool.position.set(1.6, 0.22, 0.35);
  const towel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 28), new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 1 }));
  towel.rotation.z = Math.PI / 2; towel.position.set(1.6, 0.49, 0.35);
  for (const m of [stool, towel]) { m.castShadow = m.receiveShadow = true; scene.add(m); }

  let raf = 0, busy = 0, px = 0, py = 0, sx = 0, sy = 0;
  const frame = () => {
    raf = 0;
    sx += (px - sx) * 0.06; sy += (py - sy) * 0.06;
    const tall = cam.aspect < 1;
    cam.position.set((tall ? -0.5 : -1.15) + sx * 0.5, 1.62 - sy * 0.25, tall ? 5.3 : 4.35);
    cam.lookAt(tall ? 0.35 : 0.42, tall ? 1.05 : 0.98, -0.7);
    r.render(scene, cam);
    if (Math.abs(px - sx) + Math.abs(py - sy) > 0.002 || --busy > 0) raf = requestAnimationFrame(frame);
  };
  function wake() { busy = 4; raf ||= requestAnimationFrame(frame); }
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight;
    cam.aspect = w / h; cam.fov = w < h ? 46 : 38; cam.updateProjectionMatrix();
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); r.setSize(w, h, false); wake();
  };
  addEventListener("resize", size);
  THREE.DefaultLoadingManager.onLoad = wake;
  if (moving) box.addEventListener("pointermove", (e) => { const b = box.getBoundingClientRect(); px = (e.clientX - b.left) / b.width - 0.5; py = (e.clientY - b.top) / b.height - 0.5; wake(); });
  size();

  const form = document.querySelector<HTMLFormElement>("[data-mix]")!;
  const val = (n) => String(new FormData(form).get(n));
  form.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === "floor") setFloor(t.value);
    if (t.name === "wall") setWall(t.value);
    if (t.name === "tap") { const [c, k] = METAL[t.value]; const to = new THREE.Color(c); gsap.to(metal.color, { r: to.r, g: to.g, b: to.b, duration: 0.6, onUpdate: wake }); gsap.to(metal, { roughness: k, duration: 0.6 }); }
  });
  const go = () => { setFloor(val("floor")); setWall(val("wall")); const [c, k] = METAL[val("tap")]; metal.color.set(c); metal.roughness = k; box.dataset.live = ""; };
  if (!moving) return go();
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); go(); } }, { threshold: 0.35 }).observe(box);
}
