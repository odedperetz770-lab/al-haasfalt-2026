// @ts-nocheck -- plain WebGL, same as the other scene scripts.
/**
 * The opening of the sales page on a filmed road (Oded, 29.12.2026: "אולטרה ריאל").
 * The road is real footage, a seamless loop of exactly 108 metres. The screens are drawn over it, live, so every
 * screen plays its sample site and the last one carries the visitor's own name. The film is the clock: the distance
 * driven is read from the frame on the screen, so the screens stand on the ground and never slide.
 * Footage: Trucker Dan, pexels.com/video/37966915 (Pexels licence), graded for dusk.
 */
import { setVideo } from "./video-source";
import type { OwnScreen } from "./own-screen";

interface Site { id: string }

/* the camera of the footage, in pixels of the 1920x1080 frame and metres */
const PW = 1920, PH = 1080, VX = 965, VY = 582, F = 950.6, EYE = 2.3, LOOP = 108;
/** Metres between two screens, and from the start to the first one. */
const GAP = 38, FIRST = 78, PASSED = 8.5, SHOW = 29;

const VS = "attribute vec4 p;attribute vec2 a;uniform vec4 view;varying vec2 v;varying vec2 s;void main(){v=a;s=p.xy/p.w;vec2 c=(s-view.xy)/view.zw;gl_Position=vec4(c.x*p.w,-c.y*p.w,0.,p.w);}";
const HEAD = "precision highp float;varying vec2 v;varying vec2 s;";
/* the road, with every screen mirrored in the water on it */
const ROAD = `${HEAD}uniform sampler2D plate,soft0,soft1,soft2;uniform vec4 crop;uniform vec4 b[3];uniform vec4 r[3];uniform vec3 avg[3];
vec3 mirror(sampler2D t,vec4 b,vec4 r,float x,float dy){
 // the ray that leaves the wet road, met with the screen
 float den=x*(-r.y)+r.x;float k=(b.x*(-r.y)+b.y*r.x)/den;vec3 c=vec3(0.);float n=0.;
 for(int i=-4;i<=4;i++){float g=float(i),w=exp(-g*g*.11);float d=max(dy*(1.+g*.045)+g*1.6,1.);
  float Y=-${EYE.toFixed(2)}+k*d/${F.toFixed(1)};float u=((k*x-b.x)*r.x+(k-b.y)*r.y)/b.z+.5,q=(Y-r.z)/b.w;
  vec2 e=smoothstep(vec2(-.05),vec2(.05),vec2(u,q))*smoothstep(vec2(1.05),vec2(.95),vec2(u,q));
  c+=texture2D(t,clamp(vec2(u,1.-q),.02,.98)).rgb*e.x*e.y*w;n+=w;}
 return c/n*step(0.,k);}
void main(){vec2 uv=(s-crop.xy)/crop.zw;vec3 P=pow(texture2D(plate,uv).rgb,vec3(2.2));
 float dy=s.y-${VY.toFixed(1)},x=(s.x-${VX.toFixed(1)})/${F.toFixed(1)};vec3 c=P;
 if(dy>2.){float d=${(F * EYE).toFixed(1)}/dy,X=x*d,l=dot(P,vec3(.33));
  float road=smoothstep(3.2,2.7,X)*smoothstep(-14.,-12.5,X),fres=.10+.62*exp(-dy/250.);
  float wet=road*fres*clamp(.55+l*9.,0.,1.5);
  vec3 m=mirror(soft0,b[0],r[0],x,dy)*r[0].w+mirror(soft1,b[1],r[1],x,dy)*r[1].w+mirror(soft2,b[2],r[2],x,dy)*r[2].w;
  c+=m*m*wet*.72;
  for(int i=0;i<3;i++){vec2 g=vec2(X-b[i].x,d-b[i].y+1.5);c+=P*avg[i]*avg[i]*exp(-(g.x*g.x/60.+g.y*g.y/70.))*mix(9.,3.4,road)*r[i].w;}
 }
 gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;
const PICTURE = `${HEAD}uniform sampler2D t;uniform float fog,near;uniform vec2 cells;
void main(){vec3 c=texture2D(t,v).rgb;c=pow(c,vec3(2.2))*.86;
 vec2 g=abs(fract(v*cells)-.5);c*=mix(1.,.80+.34*smoothstep(.5,.2,max(g.x,g.y)),near);
 c=mix(vec3(.052,.034,.022),c,fog);gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;
const STEEL = `${HEAD}uniform vec3 color;uniform float fog;uniform vec2 fade;void main(){vec3 c=mix(vec3(.052,.034,.022),color*(.75+.5*v.x),fog);float a=smoothstep(fade.x,fade.y,v.y);gl_FragColor=vec4(pow(c,vec3(.4545))*a,a);}`;
const GLOW = `${HEAD}uniform vec3 color;uniform float on;void main(){vec2 q=max(abs(v-.5)-vec2(.25),0.)*4.;float d=length(q);float a=exp(-d*d*4.6)*smoothstep(1.,.35,d)*on;gl_FragColor=vec4(color*a,0.);}`;

const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function mountRoad(section: HTMLElement, sites: Site[], own: OwnScreen, dir: string, cb: { at(i: number, end: number): void; fail(): void }) {
  const host = section.querySelector<HTMLCanvasElement>("canvas[data-road]")!;
  const gl = host.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl");
  let W = host.clientWidth, H = host.clientHeight;
  const tall = W / H < 0.9, N = sites.length, END = FIRST + (N - 1) * GAP + 46;
  /** What part of the frame the file holds. */
  const crop = tall ? [740, 0, 1060, PH] : [0, 0, PW, PH];

  /* ---- programs */
  const build = (fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link");
    const at: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n: string) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) };
  };
  const road = build(ROAD), picture = build(PICTURE), steel = build(STEEL), glow = build(GLOW);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([12, 11, 9]));
    return t;
  };
  const fill = (t, img) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); };
  const bind = (slot: number, t) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE0); };

  /* ---- the screens: right of the road, and on a wide window also left of it */
  const small = Object.assign(document.createElement("canvas"), { width: 24, height: 16 });
  const pen = small.getContext("2d", { willReadFrequently: true })!;
  const screen = (x: number, z: number, w: number, h: number, lift: number, turn: number) => ({ x, z, w, h, lift, c: Math.cos(turn), s: Math.sin(turn), tex: texture(), soft: texture(), avg: [0.03, 0.03, 0.03], big: 1, fresh: 0 });
  /** A tiny copy of the picture: its blur in the water, and the colour of its light. */
  const soften = (b, img) => {
    pen.drawImage(img, 0, 0, 24, 16);
    fill(b.soft, small);
    const d = pen.getImageData(0, 0, 24, 16).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k];
    b.avg = m.map((v) => v / 384 / 255);
  };
  const shape = tall ? "mobile" : "desktop";
  const boards = sites.map((s, i) => {
    const left = !tall && i % 2 === 0;
    const b = tall ? screen(6.7, 0, 4.7, 10.17, 1.7, -0.24) : left ? screen(-16.4, 0, 11.2, 7, 2.1, 0.34) : screen(10.4, 0, 11.2, 7, 2.1, -0.3);
    b.z = FIRST + i * GAP + (left ? 5 : 0);
    const img = new Image();
    img.onload = () => { fill(b.tex, img); soften(b, img); wake(); };
    img.src = `/images/business-website/${dir}${s.id}-${shape}.webp`;
    const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
    return Object.assign(b, { v, url: `/videos/business-website/${dir}${s.id}-${shape}.mp4` });
  });
  // the visitor's own screen hangs over the road, as a road sign does
  const last = tall ? screen(1.4, 0, 9.4, 5.29, 4.5, 0) : screen(-0.7, 0, 10.9, 6.13, 4.35, 0);
  const AWAY = tall ? 20 : 17.5;
  last.z = END + AWAY;
  let paintOwn = true;
  own.ready = () => { paintOwn = true; wake(); };

  /* ---- the footage */
  const film = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto" });
  const plate = texture();
  let clock = -1, metres = 0, ready = false, rate = 0, want = 0, run = true, seen = false, raf = 0, prev = 0, at = -2, veil = 0, jump = -1, calm = 0;
  const still = new Image();
  still.onload = () => { if (!ready) { fill(plate, still); ready = true; wake(); } };
  still.src = `/images/business-website/road-plate-${tall ? "tall" : "wide"}.webp`;
  const step = (now: number, meta?: { mediaTime: number }) => {
    if (film.readyState > 1) {
      const t = meta?.mediaTime ?? film.currentTime, len = film.duration || 11.25;
      if (t !== clock) {
        fill(plate, film);
        ready = true;
        if (clock >= 0) { let d = t - clock; if (d < -len / 2) d += len; if (d > 0 && d < 1.5) metres = Math.min(END, metres + (d / len) * LOOP); }
        clock = t;
      }
    }
  };
  const exact = "requestVideoFrameCallback" in film;
  const watch = (now, meta) => { step(now, meta); (film as any).requestVideoFrameCallback(watch); };
  if (exact) (film as any).requestVideoFrameCallback(watch);
  let asked = false;
  const roll = () => {
    // the browser may refuse to play by itself (battery saver): the road then stands still and the arrows still work
    if (rate > 0.06 && seen) { film.playbackRate = Math.min(2, Math.max(0.1, rate)); if (film.paused && !asked) { asked = true; film.play().catch(() => {}).finally(() => { asked = false; }); } }
    else if (!film.paused) film.pause();
  };
  setVideo(film, `/videos/business-website/road-${tall ? "tall" : "wide"}.mp4`).then(() => { roll(); wake(); });
  section.addEventListener("pointerdown", () => { if (run && seen && film.paused && rate > 0.06) film.play().catch(() => {}); });

  /* ---- drawing */
  const at3 = (b, x: number, y: number, o = 0) => {
    const z = b.z - metres - x * b.s + o * b.c, X = b.x + x * b.c + o * b.s;
    const d = Math.max(z, 0.4);
    return [(VX / 1) * d + F * X, VY * d + F * (EYE - y), 0, d];
  };
  const quad = (b, c: number[][], uv = [0, 0, 1, 0, 1, 1, 0, 1]) => {
    const p = c.map(([x, y, o]) => at3(b, x, y, o)), d: number[] = [];
    for (const i of [0, 1, 2, 0, 2, 3]) d.push(...p[i], uv[i * 2], uv[i * 2 + 1]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  let view = [0, 0, 1, 1];
  const use = (g) => { gl.useProgram(g.p); gl.uniform4f(g.u("view"), view[0], view[1], view[2], view[3]); };
  /** The camera turns a little to the screen that comes near. */
  const look = () => {
    const base = Math.max(W / crop[2], H / PH) * (tall ? Math.max(1, 1.02) : 1.03);
    let x = tall ? 1090 : PW / 2, y = tall ? 540 : 520, k = base;
    const aim = (b, on: number, cx: number, cy: number, zoom: number) => { x += (cx - x) * on; y += (cy - y) * on; k += (base * zoom - k) * on; };
    for (const b of boards) {
      const z = b.z - metres;
      if (z < 2 || z > 60) continue;
      const on = ease(38, 15, z) * ease(6.5, 9.5, z), px = VX + (F * b.x) / z, py = VY + (F * (EYE - b.lift - b.h / 2)) / z;
      aim(b, on * (tall ? 0.94 : 0.62), px, py + (tall ? (0.17 * H) / k : 40), tall ? 1.12 : 1.16);
    }
    const z = last.z - metres, on = ease(AWAY + 30, AWAY, z), hw0 = W / 2 / base;
    if (on > 0) aim(last, on, VX + (F * last.x) / z + (tall ? 0 : hw0 * 0.36), VY + (F * (EYE - last.lift - last.h / 2)) / z + (tall ? (H * 0.2) / base : 60), 1);
    y += Math.sin(clock * 9) * 0.5 * rate;
    const hw = W / 2 / k, hh = H / 2 / k;
    x = Math.min(crop[0] + crop[2] - hw, Math.max(crop[0] + hw, x));
    y = Math.min(PH - hh, Math.max(hh, y));
    view = [x, y, hw, hh];
  };
  const steelAt = (b, corners: number[][], color: number[], fade = [-1, -0.5], uv?: number[]) => { gl.uniform3fv(steel.u("color"), color); gl.uniform2fv(steel.u("fade"), fade); quad(b, corners, uv); };
  const board = (b, gantry = false) => {
    const z = b.z - metres;
    if (z < 3 || z > 190) return;
    const fog = Math.exp(-z * 0.0045), hw = b.w / 2, e = 0.17, top = b.lift + b.h, dark = [0.011, 0.0105, 0.01], mid = [0.02, 0.0195, 0.018];
    use(glow);
    gl.uniform3fv(glow.u("color"), b.avg.map((v) => v * 0.2));
    gl.uniform1f(glow.u("on"), Math.min(1, fog * 1.1));
    quad(b, [[-b.w, b.lift - b.h / 2, -0.1], [b.w, b.lift - b.h / 2, -0.1], [b.w, top + b.h / 2, -0.1], [-b.w, top + b.h / 2, -0.1]]);
    use(steel);
    gl.uniform1f(steel.u("fog"), fog);
    const post = (x: number, w: number, y: number) => steelAt(b, [[x - w, -0.25, 0.35], [x + w, -0.25, 0.35], [x + w, y, 0.35], [x - w, y, 0.35]], mid, gantry ? [-1, -0.5] : [0.06, 0.24]);
    if (gantry) {
      for (const x of [-hw - 0.75, hw + 0.75]) post(x, 0.24, top + 0.5);
      for (const y of [b.lift + 0.5, top - 0.3]) steelAt(b, [[-hw - 0.8, y - 0.16, 0.3], [hw + 0.8, y - 0.16, 0.3], [hw + 0.8, y + 0.16, 0.3], [-hw - 0.8, y + 0.16, 0.3]], mid);
    } else {
      for (const x of [-0.3 * b.w, 0.3 * b.w]) post(x, 0.17, b.lift + 0.2);
      // the side of the cabinet that faces us
      const sx = b.x > 0 ? -hw - e : hw + e;
      steelAt(b, [[sx, b.lift - e, 0], [sx, b.lift - e, 0.55], [sx, top + e, 0.55], [sx, top + e, 0]], dark);
    }
    steelAt(b, [[-hw - e, b.lift - e, 0], [hw + e, b.lift - e, 0], [hw + e, top + e, 0], [-hw - e, top + e, 0]], dark);
    use(picture);
    bind(0, b.tex);
    gl.uniform1i(picture.u("t"), 0);
    gl.uniform1f(picture.u("fog"), fog);
    gl.uniform1f(picture.u("near"), ease(13, 8, z) * 0.6);
    gl.uniform2f(picture.u("cells"), b.w * 26, b.h * 26);
    quad(b, [[-hw, top, -0.02], [hw, top, -0.02], [hw, b.lift, -0.02], [-hw, b.lift, -0.02]]);
  };
  const draw = () => {
    look();
    gl.viewport(0, 0, host.width, host.height);
    use(road);
    // the three nearest screens light the road
    const near = [...boards, last].filter((b) => b.z - metres > 4 && b.z - metres < 150).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const b = near[i];
      bind(i + 1, b?.soft ?? plate);
      gl.uniform1i(road.u(`soft${i}`), i + 1);
      gl.uniform4f(road.u(`b[${i}]`), b?.x ?? 0, b ? b.z - metres : 999, b?.w ?? 1, b?.h ?? 1);
      gl.uniform4f(road.u(`r[${i}]`), b?.c ?? 1, b ? -b.s : 0, b?.lift ?? 0, b ? Math.exp(-(b.z - metres) * 0.0045) : 0);
      gl.uniform3fv(road.u(`avg[${i}]`), b?.avg ?? [0, 0, 0]);
    }
    bind(0, plate);
    gl.uniform1i(road.u("plate"), 0);
    gl.uniform4f(road.u("crop"), crop[0], crop[1], crop[2], crop[3]);
    const [x, y, hw, hh] = view, c = [[x - hw, y - hh], [x + hw, y - hh], [x + hw, y + hh], [x - hw, y + hh]], d: number[] = [];
    for (const i of [0, 1, 2, 0, 2, 3]) d.push(c[i][0], c[i][1], 0, 1, 0, 0);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    board(last, true);
    for (let i = N - 1; i >= 0; i--) board(boards[i]);
  };

  /* ---- the drive */
  const films = () => {
    boards.forEach((b, i) => {
      if (!(seen && run && (i === at || i === at + 1 || (at < 0 && i < 2)))) return void b.v.pause();
      setVideo(b.v, b.url).then(() => b.v.play()).catch(() => {});
    });
    own.play(seen && run && at >= N - 1);
  };
  const place = () => {
    const near = boards.findIndex((b) => b.z - metres > PASSED), end = ease(END - 24, END, metres);
    const i = metres < FIRST - 34 ? -1 : near < 0 || end > 0.35 ? N : near;
    if (i !== at) { at = i; films(); }
    cb.at(i, end);
    return end;
  };
  const frame = (now: number) => {
    raf = 0;
    if (!seen) return;
    const dt = Math.min(60, now - (prev || now));
    prev = now;
    if (!exact) step(now);
    if (jump >= 0) {
      veil = Math.min(1, veil + dt / 190);
      if (veil >= 1) { metres = jump; jump = -1; }
    } else if (veil > 0) veil = Math.max(0, veil - dt / 320);
    host.style.filter = veil ? `brightness(${(1 - veil * 0.94).toFixed(3)})` : "";
    const end = place();
    // slower beside a screen, so that it can be read; to a full stop under the last one
    const next = boards.find((b) => b.z - metres > PASSED), z = next ? next.z - metres : 99;
    const pace = metres >= END - 0.02 ? 0 : at < 0 ? 0.62 : z < 99 ? 1.4 - 0.9 * ease(37, 24, z) : Math.max(0.12, Math.min(1, (END - metres) / 16));
    const goal = run && want && jump < 0 ? pace : 0;
    rate += (goal - rate) * (1 - Math.exp(-dt / (goal ? 420 : 160)));
    if (!goal && rate < 0.08) rate = 0;
    roll();
    for (const i of [at < 0 ? 0 : at, at < 0 ? 1 : at + 1]) {
      const b = boards[i];
      if (!b || b.v.readyState < 2 || b.v.paused) continue;
      fill(b.tex, b.v);
      if (now - b.fresh > 180) { b.fresh = now; soften(b, b.v); }
    }
    if (last.z - metres < 150 && (paintOwn || end > 0)) { paintOwn = own.draw(now); fill(last.tex, own.canvas); if (now - last.fresh > 180) { last.fresh = now; soften(last, own.canvas); } }
    if (ready) {
      draw();
      if (!host.dataset.on) { host.dataset.on = "1"; section.dataset.live = "1"; }
    }
    const busy = run || rate > 0 || veil > 0 || jump >= 0 || paintOwn;
    calm = busy ? 0 : calm + 1;
    if (calm < 4) raf = requestAnimationFrame(frame);
  };
  function wake() { calm = 0; if (!raf && seen) { prev = 0; raf = requestAnimationFrame(frame); } }
  const size = () => {
    W = host.clientWidth; H = host.clientHeight;
    const k = Math.min(devicePixelRatio || 1, tall ? 2 : 1.5);
    host.width = Math.round(W * k); host.height = Math.round(H * k);
  };
  size();
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth === width && tall) return; width = innerWidth; size(); wake(); });
  host.addEventListener("webglcontextlost", (e) => { e.preventDefault(); film.pause(); cb.fail(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) film.pause(); films(); wake(); }).observe(host);

  return {
    /** Where the car is: 0 at the start, one unit for every screen, N at the last. */
    where: () => (metres >= END - 0.05 ? N + 1 : Math.max(0, Math.min(N, (metres - (FIRST - GAP)) / GAP))),
    done: () => metres >= END - 0.05,
    go(on: boolean) { want = on ? 1 : 0; wake(); },
    ride(i: number) { jump = i < 0 ? 0 : i >= N ? END - 9 : boards[i].z - SHOW; wake(); },
    motion(on: boolean) { run = on; films(); wake(); },
    wake() { paintOwn = true; if (at >= N - 1) films(); wake(); },
  };
}
