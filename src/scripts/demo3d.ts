// @ts-nocheck -- three ships without types here; this file only draws the demo sites' 3D scenes.
/**
 * One 3D scene per demo site, built from code (no model files). [data-scene="<id>"] holds an SVG drawing that
 * stays as the fallback: no WebGL, no JS or a failed load simply leave the drawing in place.
 * Drag to rotate; scrolling turns the scene a little. Reduced motion: a still frame that can still be dragged.
 * Rendering stops while the scene is off screen or the tab is hidden.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const mat = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const mesh = (geo, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const lathe = (points, seg = 56) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const bounce = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 11));
const edges = (m, color, opacity = 1) => {
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })));
  return m;
};
// Fixed pseudo-random so every visit lays the same table.
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- 1. Air conditioning: the drawing comes alive ---------- */
function contractor(g, camera) {
  camera.position.set(8.4, 5.0, 11.2);
  const navy = "#262b2d";
  const line = (m) => edges(m, navy);
  const wall = line(mesh(new THREE.BoxGeometry(0.5, 5, 4.4), mat("#d6d8d5", 0.9, 0, { transparent: true }), 0, 0.2, 0));
  g.add(wall);
  g.add(line(mesh(new THREE.BoxGeometry(8.4, 0.2, 4.4), mat("#c2c5c2", 0.9), 0, -2.4, 0)));
  const unit = mesh(new RoundedBoxGeometry(1.0, 1.05, 3.3, 5, 0.2), mat("#ffffff", 0.25), 0.78, 1.7, 0);
  g.add(unit);
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.07, 2.8), mat(navy, 0.5), 1.06, 1.2, 0));
  const flap = mesh(new THREE.BoxGeometry(0.5, 0.05, 2.8), mat("#eeefec", 0.3), 1.25, 1.12, 0);
  g.add(flap);
  const led = mesh(new THREE.SphereGeometry(0.07, 16, 16), mat("#f4c400", 0.4, 0, { emissive: "#f4c400", emissiveIntensity: 2 }), 1.29, 1.85, 1.25);
  g.add(led);
  // outdoor unit and its fan
  g.add(line(mesh(new RoundedBoxGeometry(1.5, 2.1, 2.5, 3, 0.08), mat("#f5f5f2", 0.45), -2.3, -1.1, 0)));
  const fan = new THREE.Group();
  fan.position.set(-3.1, -1.05, 0);
  for (let i = 0; i < 5; i++) {
    const arm = new THREE.Group();
    const blade = mesh(new THREE.BoxGeometry(0.05, 0.72, 0.36), mat(navy, 0.4), 0, 0.44, 0);
    blade.rotation.y = 0.55;
    arm.add(blade);
    arm.rotation.x = (i / 5) * Math.PI * 2;
    fan.add(arm);
  }
  fan.add(mesh(new THREE.SphereGeometry(0.16, 20, 20), mat("#f4c400", 0.4)));
  g.add(fan);
  for (const r of [0.9, 0.62, 0.34]) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.025, 8, 48), mat("#4d5352", 0.4, 0.5), -3.22, -1.05, 0);
    ring.rotation.y = Math.PI / 2;
    g.add(ring);
  }
  // pipes through the wall with refrigerant running in them
  const paths = [
    [new THREE.CatmullRomCurve3([v(-1.6, -0.6, 0.8), v(-0.85, -0.6, 0.8), v(-0.7, 0.4, 0.8), v(-0.7, 1.5, 0.8), v(0, 1.75, 0.8), v(0.6, 1.75, 0.8)]), "#c26a2c"],
    [new THREE.CatmullRomCurve3([v(-1.6, -1.0, 1.25), v(-0.7, -1.0, 1.25), v(-0.5, 0.2, 1.25), v(-0.5, 1.2, 1.25), v(0, 1.5, 1.25), v(0.6, 1.5, 1.25)]), "#2f7fc4"],
  ];
  const beads = [];
  paths.forEach(([curve, color], n) => {
    g.add(mesh(new THREE.TubeGeometry(curve, 80, 0.1, 12), mat(color, 0.3, 0.55)));
    for (let i = 0; i < 9; i++) {
      const b = mesh(new THREE.SphereGeometry(0.145, 12, 12), mat(n ? "#9ed4ff" : "#f4c400", 0.3, 0, { emissive: n ? "#4aa8f0" : "#f4c400", emissiveIntensity: 0.7 }));
      g.add(b);
      beads.push({ b, curve, o: i / 9, dir: n ? 1 : -1 });
    }
  });
  // breaker panel
  g.add(line(mesh(new RoundedBoxGeometry(0.3, 1.7, 1.9, 3, 0.05), mat("#ffffff", 0.4), 0.42, -1.05, -0.9)));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) g.add(mesh(new THREE.BoxGeometry(0.16, 0.46, 0.2), mat(r === 0 && c === 5 ? "#f4c400" : navy, 0.45), 0.6, -0.72 - r * 0.68, -1.6 + c * 0.28));
  // cold air
  const air = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.028, 0.3, 3, 8), new THREE.MeshBasicMaterial({ color: "#4aa8f0", transparent: true, opacity: 0.75 }), 70);
  const rnd = seeded(7);
  const seeds = Array.from({ length: 70 }, () => [rnd(), rnd() * 2.6 - 1.3, rnd() * 0.5]);
  const dummy = new THREE.Object3D();
  g.add(air);
  g.position.set(0.5, 0.2, 0);
  const cold = new THREE.Color("#4aa8f0"), hot = new THREE.Color("#ef7a1a");
  let heat = 0;
  return (t, scroll, intro, mode) => {
    heat += ((mode === 1 ? 1 : 0) - heat) * 0.06;
    air.material.color.lerpColors(cold, hot, heat);
    wall.material.opacity += ((mode === 2 ? 0.16 : 1) - wall.material.opacity) * 0.08;
    wall.castShadow = mode !== 2;
    fan.rotation.x = t * 5;
    flap.rotation.z = -0.35 + Math.sin(t * 0.9) * 0.22;
    beads.forEach((q) => q.b.position.copy(q.curve.getPointAt((((q.o + t * 0.09 * q.dir) % 1) + 1) % 1)));
    seeds.forEach(([o, z, j], i) => {
      const k = (o + t * 0.28) % 1;
      dummy.position.set(1.4 + k * 2.6 + j * 0.3, 1.0 - k * k * (2.5 - heat * 1.7) + Math.sin(t * 2 + o * 20) * 0.05, z * (1 + k * 0.35));
      dummy.rotation.z = Math.PI / 2 - 0.35 - k * 0.9;
      dummy.scale.setScalar(Math.sin(k * Math.PI));
      dummy.updateMatrix();
      air.setMatrixAt(i, dummy.matrix);
    });
    air.instanceMatrix.needsUpdate = true;
  };
}

/* ---------- 2. Physiotherapy: a spine that moves gently ---------- */
function clinic(g, camera) {
  camera.position.set(0, 0.2, 10.4);
  const bone = mat("#fbf6ea", 0.42);
  const disc = mat("#5E7F6B", 0.35);
  const N = 15;
  const parts = [];
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const s = 1.12 - k * 0.52;
    const p = new THREE.Group();
    const tone = bone.clone();
    const body = mesh(lathe([[0, -0.2], [0.44, -0.2], [0.5, -0.15], [0.41, 0], [0.5, 0.15], [0.44, 0.2], [0, 0.2]], 40), tone);
    body.scale.set(1.08, 1, 0.82);
    p.add(body);
    const arch = mesh(new THREE.TorusGeometry(0.27, 0.085, 12, 28), tone, 0, 0, -0.5);
    arch.rotation.x = Math.PI / 2;
    p.add(arch);
    const back = mesh(new THREE.CapsuleGeometry(0.085, 0.46, 6, 14), tone, 0, -0.13, -0.98);
    back.rotation.x = Math.PI / 2 - 0.42;
    p.add(back);
    for (const side of [-1, 1]) {
      const wing = mesh(new THREE.CapsuleGeometry(0.075, 0.44, 6, 14), tone, side * 0.58, 0.02, -0.5);
      wing.rotation.z = Math.PI / 2 + side * 0.22;
      p.add(wing);
    }
    if (i < N - 1) {
      const d = mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.13, 36), disc, 0, 0.27, 0);
      d.scale.set(1.08, 1, 0.82);
      p.add(d);
    }
    p.scale.setScalar(s);
    g.add(p);
    parts.push({ p, k, s, tone });
  }
  const leaves = [];
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.3, 0, 0, 0.5);
  shape.quadraticCurveTo(-0.3, 0, 0, -0.5);
  const rnd = seeded(23);
  for (let i = 0; i < 16; i++) {
    const l = mesh(new THREE.ShapeGeometry(shape, 12), mat(i % 3 ? "#7f9f8a" : "#4A6655", 0.7, 0, { side: THREE.DoubleSide }));
    l.scale.setScalar(0.45 + rnd() * 0.4);
    g.add(l);
    leaves.push({ l, a: rnd() * 6.28, r: 1.6 + rnd() * 0.9, y: rnd() * 6 - 3, s: 0.12 + rnd() * 0.12 });
  }
  const calm = new THREE.Color("#fbf6ea"), focus = new THREE.Color("#7fa88e");
  const zones = [null, [0.72, 1.01], [0.34, 0.72], [-0.01, 0.34]];
  return (t, scroll, intro, mode) => {
    let y = -3.05;
    parts.forEach(({ p, k, s, tone }) => {
      const zone = zones[mode];
      const on = zone && k >= zone[0] && k < zone[1];
      tone.color.lerp(on ? focus : calm, 0.07);
      const bend = Math.sin(t * 0.7 + k * 1.6) * 0.34 * k + (on ? Math.sin(t * 2.2 + k * 5) * 0.05 : 0);
      const inn = ease(intro * 2.2 - k * 1.1);
      p.position.set(bend, y + (1 - inn) * 2.2, Math.sin(k * Math.PI * 2 + 0.5) * 0.38);
      p.rotation.set(Math.cos(k * Math.PI * 2 + 0.5) * -0.26, bend * 0.5, -Math.cos(t * 0.7 + k * 1.6) * 0.16 * k);
      p.scale.setScalar(Math.max(0.001, s * inn));
      y += 0.54 * s;
    });
    leaves.forEach(({ l, a, r, y: ly, s }) => {
      const n = a + t * s;
      l.position.set(Math.cos(n) * r, ly + Math.sin(t * 0.6 + a) * 0.25, Math.sin(n) * r);
      l.rotation.set(t * 0.3 + a, n, 0.6);
    });
  };
}

/* ---------- 3. Mortgage advice: a house rising from its plan, and a key ---------- */
function advisor(g, camera) {
  camera.position.set(7.4, 6.0, 9.9);
  const gold = mat("#d0a65c", 0.24, 1);
  const dark = mat("#17464a", 0.5, 0.25);
  const G = "#d9b46c";
  g.add(edges(mesh(new THREE.BoxGeometry(6, 0.16, 4.8), dark, 0, -1.4, 0), G));
  const walls = [
    [0, -2.2, 5.4, 0.14], [-2.63, 0, 0.14, 4.5], [2.63, 0, 0.14, 4.5], [-1.75, 2.2, 1.9, 0.14], [1.75, 2.2, 1.9, 0.14],
    [0.5, -1.2, 0.12, 2], [1.75, -0.25, 1.8, 0.12], [-1.5, 0.2, 2.3, 0.12],
  ].map(([x, z, w, d], i) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, -1.32, z);
    pivot.add(edges(mesh(new THREE.BoxGeometry(w, 1.7, d).translate(0, 0.85, 0), dark), G));
    g.add(pivot);
    return { pivot, i };
  });
  const roof = new THREE.Group();
  const tri = new THREE.Shape([new THREE.Vector2(-3.1, 0), new THREE.Vector2(3.1, 0), new THREE.Vector2(0, 1.7)]);
  const rg = new THREE.ExtrudeGeometry(tri, { depth: 5.1, bevelEnabled: false }).translate(0, 0, -2.55);
  roof.add(edges(mesh(rg, mat("#d0a65c", 0.3, 0.9, { transparent: true, opacity: 0.13, depthWrite: false })), "#efcf8d"));
  roof.children[0].castShadow = false;
  g.add(roof);
  const lamp = new THREE.PointLight("#ffcf7a", 14, 7);
  lamp.position.set(-0.6, -0.4, 0.4);
  g.add(lamp);
  const key = new THREE.Group();
  key.add(mesh(new THREE.TorusGeometry(0.5, 0.11, 18, 48), gold, 0, 1.15, 0));
  key.add(mesh(new THREE.TorusGeometry(0.2, 0.06, 14, 36), gold, 0, 1.15, 0));
  key.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.9, 24), gold, 0, -0.25, 0));
  key.add(mesh(new THREE.TorusGeometry(0.14, 0.05, 12, 28).rotateX(Math.PI / 2), gold, 0, 0.55, 0));
  [[-0.95, 0.5], [-0.68, 0.34], [-1.14, 0.3]].forEach(([y, w]) => key.add(mesh(new RoundedBoxGeometry(w, 0.15, 0.13, 3, 0.03), gold, w / 2, y, 0)));
  g.add(key);
  g.position.y = -0.35;
  let high = 1, lid = 1;
  return (t, scroll, intro, mode) => {
    high += ((mode === 1 ? 0.05 : 1) - high) * 0.07;
    lid += ((mode === 0 ? 1 : 0) - lid) * 0.07;
    walls.forEach(({ pivot, i }) => (pivot.scale.y = Math.max(0.01, ease(intro * 2.4 - i * 0.16) * high)));
    const up = ease(intro * 1.8 - 0.8) * lid;
    roof.position.y = 0.42 + (1 - up) * 3 + 0.14 + Math.sin(t * 0.8) * 0.12 + scroll * 1.6;
    roof.visible = up > 0.03;
    roof.children[0].material.opacity = 0.13 * up;
    key.position.set(2.7, 0.75 + Math.sin(t * 1.1) * 0.16, 3.1);
    key.rotation.set(0.12, t * 0.9, -0.32);
    lamp.intensity = 12 + Math.sin(t * 2.3) * 2;
  };
}

/* ---------- 4. Fitness: a kettlebell on the beat ---------- */
function fitness(g, camera) {
  camera.position.set(0, 0.5, 9);
  const iron = mat("#242322", 0.34, 0.55);
  const lime = mat("#c81f2b", 0.35, 0, { emissive: "#8f2414", emissiveIntensity: 0.45 });
  const bell = new THREE.Group();
  const ball = mesh(new THREE.SphereGeometry(1.55, 64, 48), iron, 0, -0.7, 0);
  ball.scale.set(1, 0.94, 1);
  bell.add(ball);
  bell.add(mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.2, 56), iron, 0, -2.12, 0));
  const handle = new THREE.CatmullRomCurve3([v(-0.8, 0.35, 0), v(-1.04, 1.1, 0), v(-0.82, 1.78, 0), v(0, 1.98, 0), v(0.82, 1.78, 0), v(1.04, 1.1, 0), v(0.8, 0.35, 0)]);
  bell.add(mesh(new THREE.TubeGeometry(handle, 90, 0.24, 24), iron));
  for (const side of [-1, 1]) {
    const cuff = mesh(new THREE.TorusGeometry(0.255, 0.075, 14, 32), lime, side * 1.02, 0.98, 0);
    cuff.rotation.x = Math.PI / 2;
    bell.add(cuff);
  }
  for (const side of [0, Math.PI]) {
    const face = new THREE.Group();
    face.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 56).rotateX(Math.PI / 2), lime, 0, -0.7, 1.47));
    // a pulse mark pressed into the plate
    const w = [[-0.56, 0], [-0.24, 0], [-0.1, 0.36], [0.1, -0.36], [0.24, 0], [0.56, 0]].map(([x, y]) => v(x, y - 0.7, 1.54));
    for (let i = 0; i < w.length - 1; i++) face.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(w[i], w[i + 1]), 1, 0.055, 10), iron));
    face.rotation.y = side;
    bell.add(face);
  }
  g.add(bell);
  const ringPts = [];
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * Math.PI * 2;
    const b = (i % 90) / 90;
    const beat = b > 0.4 && b < 0.6 ? Math.sin(((b - 0.4) / 0.2) * Math.PI * 2) * 0.62 : 0;
    ringPts.push(v(Math.cos(a) * 2.75, beat, Math.sin(a) * 2.75));
  }
  const ring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts, true), 720, 0.05, 10, true), lime, 0, -0.45, 0);
  g.add(ring);
  const plates = ["#f1efe9", "#c81f2b", "#3f8562"].map((c) => new THREE.Color(c));
  const sizes = [0.8, 0.95, 1.12];
  let size = 0.95, spin = 0, was = 1;
  return (t, scroll, intro, mode) => {
    if (mode !== was) {
      was = mode;
      spin = 1;
    }
    spin *= 0.95;
    size += (sizes[mode] - size) * 0.1;
    lime.color.lerp(plates[mode], 0.09);
    lime.emissive.copy(lime.color).multiplyScalar(0.25);
    const b = (t * 1.15) % 1;
    const hit = Math.exp(-b * 9) + 0.5 * Math.exp(-Math.max(0, b - 0.22) * 12) * (b > 0.22 ? 1 : 0);
    bell.scale.setScalar(size * (1 + hit * 0.045));
    bell.rotation.y = t * 0.55 + (1 - spin) * Math.PI * 2;
    bell.rotation.z = Math.sin(t * 0.9) * 0.1;
    bell.position.y = (1 - bounce(intro * 1.1)) * 6;
    ring.rotation.y = -t * 0.9;
    ring.rotation.z = 0.24;
    ring.scale.setScalar(0.92 + hit * 0.09);
  };
}

/* ---------- 5. Catering: the table lays itself ---------- */
function catering(g, camera, aspect) {
  camera.position.set(0, aspect < 1.4 ? 9.6 : 7.8, aspect < 1.4 ? 9.4 : 7.4);
  const rnd = seeded(41);
  const table = mesh(new RoundedBoxGeometry(15, 0.5, 6.2, 4, 0.2), mat("#5b3823", 0.55), 0, -0.3, 0);
  g.add(table);
  for (let i = -2; i <= 2; i++) g.add(mesh(new THREE.BoxGeometry(14.8, 0.012, 0.025), mat("#3c2314", 0.9), 0, -0.045, i * 1.05));
  g.add(mesh(new THREE.BoxGeometry(14.9, 0.03, 2.3), mat("#efe2c8", 0.95), 0, -0.035, 0));
  const china = mat("#fffaf0", 0.18);
  const gold = mat("#C79A4B", 0.25, 0.95);
  const wine = mat("#6b1229", 0.12);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.24, clearcoat: 1, depthWrite: false });
  const herb = mat("#5c7a3c", 0.7, 0, { side: THREE.DoubleSide });
  const items = [];
  const put = (obj, x, z, delay) => {
    obj.position.set(x, 0, z);
    g.add(obj);
    items.push({ obj, delay, spin: (rnd() - 0.5) * 1.2 });
    return obj;
  };
  const plateGeo = lathe([[0, 0.03], [0.6, 0.03], [0.74, 0.09], [0.98, 0.14], [1.0, 0.11], [0.72, 0.03], [0.6, 0], [0, 0]]);
  const rimGeo = new THREE.TorusGeometry(0.985, 0.014, 8, 72).rotateX(Math.PI / 2);
  const glassGeo = lathe([[0, 0.02], [0.32, 0.02], [0.32, 0.04], [0.05, 0.07], [0.04, 0.62], [0.2, 0.74], [0.36, 1.0], [0.35, 1.28], [0.29, 1.5]]);
  const wineGeo = lathe([[0, 0.7], [0.17, 0.74], [0.33, 0.99], [0.335, 1.1], [0, 1.1]]);
  const leafGeo = new THREE.SphereGeometry(0.15, 12, 8).scale(1, 0.14, 0.42);
  const sprig = (n = 7) => {
    const s = new THREE.Group();
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const l = mesh(leafGeo, herb, i * 0.13, 0.05 + i * 0.012, side * 0.09);
      l.rotation.y = side * -0.7;
      s.add(l);
    }
    return s;
  };
  const seats = [[-5.4, 2.15], [-1.9, 2.15], [1.9, 2.15], [5.4, 2.15], [-5.4, -2.15], [-1.9, -2.15], [1.9, -2.15], [5.4, -2.15]];
  seats.forEach(([x, z], i) => {
    const s = new THREE.Group();
    s.add(mesh(plateGeo, china), mesh(rimGeo, gold, 0, 0.14, 0));
    const napkin = mesh(new RoundedBoxGeometry(0.5, 0.07, 0.95, 3, 0.03), mat("#7a1c34", 0.9), 0, 0.09, 0);
    napkin.rotation.y = 0.3;
    s.add(napkin);
    const twig = sprig(4);
    twig.position.set(-0.2, 0.12, 0);
    twig.rotation.y = 1.2;
    s.add(twig);
    s.add(mesh(new RoundedBoxGeometry(0.055, 0.03, 1.4, 2, 0.012), gold, 1.2, 0.02, 0), mesh(new RoundedBoxGeometry(0.055, 0.03, 1.4, 2, 0.012), gold, -1.2, 0.02, 0));
    put(s, x, z, 0.05 + i * 0.05);
    const w = new THREE.Group();
    w.add(mesh(wineGeo, wine), mesh(glassGeo, glass));
    w.children[1].castShadow = false;
    put(w, x + 1.05, z * 0.56, 0.35 + i * 0.05);
  });
  // platter
  const platter = new THREE.Group();
  const p1 = mesh(plateGeo, china);
  p1.scale.set(1.75, 1.3, 1.0);
  platter.add(p1);
  for (let i = 0; i < 9; i++) {
    const c = mesh(new THREE.SphereGeometry(0.26, 24, 18), mat(i % 2 ? "#b8692b" : "#9c5220", 0.35), Math.cos(i * 2.4) * (0.25 + i * 0.09), 0.26 + rnd() * 0.07, Math.sin(i * 2.4) * (0.14 + i * 0.045));
    c.scale.set(1.35, 0.72, 0.9);
    c.rotation.y = rnd() * 3;
    platter.add(c);
  }
  const top = sprig(6);
  top.position.set(-0.4, 0.45, 0);
  platter.add(top);
  put(platter, 0, 0, 0.5);
  const bowl = (color, fill, n, size, x, z, d) => {
    const b = new THREE.Group();
    b.add(mesh(lathe([[0, 0], [0.35, 0], [0.66, 0.26], [0.74, 0.48], [0.68, 0.46], [0.58, 0.26], [0, 0.12]]), mat(color, 0.3)));
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const r = 0.52 * Math.sqrt(i / n);
      b.add(mesh(new THREE.SphereGeometry(size, 18, 14), mat(fill[i % fill.length], 0.25), Math.cos(a) * r, 0.4 + (0.5 - r) * 0.28, Math.sin(a) * r));
    }
    put(b, x, z, d);
  };
  bowl("#5A1426", ["#c5291f", "#d9432a", "#e0762c", "#5c7a3c"], 24, 0.14, -2.7, 0.05, 0.6);
  bowl("#C79A4B", ["#4c5a26", "#6d7a34", "#33291f"], 30, 0.105, 2.75, -0.1, 0.65);
  const board = new THREE.Group();
  board.add(mesh(new RoundedBoxGeometry(2, 0.12, 0.95, 4, 0.06), mat("#a9713d", 0.7), 0, 0.06, 0));
  for (let i = 0; i < 5; i++) {
    const s = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.15, 30).rotateZ(Math.PI / 2 - 0.35), mat("#e2b46f", 0.8), -0.65 + i * 0.26, 0.38, 0);
    s.scale.z = 1.12;
    board.add(s);
    const crust = mesh(new THREE.TorusGeometry(0.33, 0.045, 10, 30).rotateY(Math.PI / 2).rotateZ(-0.35), mat("#9a5a22", 0.75), -0.65 + i * 0.26, 0.38, 0);
    board.add(crust);
  }
  put(board, 4.9, 0, 0.72);
  for (const [x, z] of [[-4.1, 0.4], [-3.95, -0.35], [1.75, 0.65], [6.7, 0.5], [-1.55, -0.75]]) {
    const l = new THREE.Group();
    const f = mesh(new THREE.SphereGeometry(0.22, 24, 18), mat("#f2c230", 0.45), 0, 0.2, 0);
    f.scale.set(1.28, 1, 1);
    f.rotation.y = rnd() * 3;
    l.add(f);
    put(l, x, z, 0.7 + rnd() * 0.2);
  }
  const flames = [];
  for (const x of [-5.6, -1.45, 3.75]) {
    const c = new THREE.Group();
    c.add(mesh(lathe([[0, 0], [0.26, 0], [0.24, 0.06], [0.07, 0.12], [0.07, 0.3], [0.13, 0.36], [0, 0.36]]), gold));
    c.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 1.0, 20), mat("#fff4dc", 0.6), 0, 0.85, 0));
    const f = mesh(new THREE.SphereGeometry(0.075, 16, 16), new THREE.MeshBasicMaterial({ color: "#ffd277" }), 0, 1.5, 0);
    f.castShadow = false;
    c.add(f);
    const li = new THREE.PointLight("#ffb24d", 5, 5);
    li.position.y = 1.6;
    c.add(li);
    flames.push({ f, li, o: x });
    put(c, x, x === -1.45 ? 0.5 : -0.55, 0.8);
  }
  for (let i = 0; i < 9; i++) {
    const s = sprig(6);
    s.rotation.y = rnd() * 6;
    put(s, -6.8 + i * 1.65, (rnd() - 0.5) * 1.5, 0.75 + rnd() * 0.2);
  }
  let night = 0, relay = -1;
  let prev = 0;
  return (t, scroll, intro, mode, stage) => {
    if (mode === 2 && prev !== 2) relay = t;
    prev = mode;
    night += ((mode === 1 ? 1 : 0) - night) * 0.05;
    stage.key.intensity = 2.6 - night * 2.25;
    stage.scene.environmentIntensity = 0.45 - night * 0.36;
    if (relay >= 0 && !stage.still) intro = Math.min(1.6, (t - relay) / 1.6);
    items.forEach(({ obj, delay, spin }) => {
      const k = bounce((intro - delay * 0.75) * 2.2);
      obj.visible = k > 0;
      obj.position.y = (1 - k) * 3.4;
      if (k < 1) obj.rotation.y = (1 - k) * spin + (obj.userData.r ??= obj.rotation.y);
    });
    flames.forEach(({ f, li, o }) => {
      const n = Math.sin(t * 9 + o) * 0.5 + Math.sin(t * 13.7 + o * 3) * 0.5;
      f.scale.set(1 - n * 0.08, 2 + n * 0.25, 1);
      li.intensity = (5 + n * 1.1) * (1 + night * 2.4);
    });
  };
}

const SCENES = {
  contractor: { modes: ["קירור", "חימום", "מבט דרך הקיר"], ask: "מה להראות?", build: contractor, sway: 0.42, key: 1.7, env: 0.42, look: [0.3, -0.5, 0] },
  clinic: { modes: ["הכול", "צוואר", "גב אמצעי", "גב תחתון"], ask: "איפה כואב?", build: clinic, sway: 0.75, start: 0.75, key: 1.9, env: 0.42, look: [0, 0.1, 0] },
  advisor: { modes: ["הבית", "התוכנית", "הקירות"], ask: "באיזה שלב אתם?", build: advisor, sway: 0.4, key: 2.2, env: 0.55, look: [0, -0.1, 0] },
  fitness: { modes: ["8 ק״ג", "16 ק״ג", "24 ק״ג"], initial: 1, ask: "כמה מרימים היום?", build: fitness, sway: 0.25, key: 3.4, env: 0.6, look: [0, -0.1, 0] },
  catering: { modes: ["אור יום", "לאור נרות", "לערוך שוב"], ask: "איך נראה הערב?", build: catering, sway: 0.13, key: 2.6, env: 0.45, look: [0, 0, 0.1] },
};

export function start(host) {
  const conf = SCENES[host.dataset.scene];
  if (!conf) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return; // no WebGL: the drawing stays
  }
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${host.dataset.label ?? "הדמיה"}, אפשר לגרור כדי לסובב`);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = conf.env;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const key = new THREE.DirectionalLight("#fff3e0", conf.key);
  key.position.set(5, 10, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, far: 30 });
  scene.add(key);
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  scene.add(root);
  const tick = conf.build(g, camera, host.clientWidth / host.clientHeight);
  const home = camera.position.clone();
  const target = new THREE.Vector3(...conf.look);

  let drag = 0, vel = 0, px = 0, held = false, visible = true, raf = 0, last = 0, time = 0, intro = still ? 1.6 : 0, mode = conf.initial ?? 0;
  const stage = { key, scene, still };
  const draw = () => {
    const r = host.getBoundingClientRect();
    const scroll = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    root.rotation.y = (conf.start ?? 0) + drag + (still ? 0 : Math.sin(time * 0.45) * conf.sway) + scroll * 0.5;
    tick(time, scroll, intro, mode, stage);
    camera.lookAt(target);
    renderer.render(scene, camera);
  };
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    time += dt;
    intro = Math.min(1.6, intro + dt / 1.6);
    if (!held) {
      drag += vel;
      vel *= 0.94;
    }
    draw();
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (still) return draw();
    if (visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 600 ? 2 : 1.6));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // A narrow frame moves the camera back so the subject still fits its width.
    const wide = host.dataset.scene === "catering" ? 0 : Math.max(1, 1.0 / camera.aspect);
    camera.position.copy(home).multiplyScalar(wide || 1);
    // Lifts the model above the row of choices.
    if (wide) camera.setViewOffset(w, h, 0, Math.min(34, h * 0.07), w, h);
    camera.updateProjectionMatrix();
    draw();
  };
  canvas.addEventListener("pointerdown", (e) => {
    held = true;
    px = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held) return;
    vel = (e.clientX - px) * 0.007;
    px = e.clientX;
    drag += vel;
    if (still) draw();
  });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => (held = false));
  host.append(canvas);
  // The visitor chooses and the model changes, as in the client site this service is measured against.
  const bar = document.createElement("div");
  bar.className = "scene-modes";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", conf.ask);
  conf.modes.forEach((label, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(i === mode));
    b.addEventListener("click", () => {
      mode = i;
      bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (conf.modes[i] === "לערוך שוב") setTimeout(() => bar.children[0].click(), 3400);
      // Reduced motion: jump to the end of the change instead of animating it.
      if (still) for (let n = 0; n < 90; n++) draw();
    });
    bar.append(b);
  });
  host.append(bar);
  host.classList.add("is-3d");
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  }).observe(host);
  document.addEventListener("visibilitychange", run);
  size();
  host.dataset.ready = "true";
}
