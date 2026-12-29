/**
 * The films of the demo sites: the opening (three real shots) and the hall of chapters, with a cut between shots that belongs to the
 * business (fire burns the frame, vent slats turn, a door swings open, light spreads, chalk dust covers the lens).
 * Without WebGL, scripts or with reduced motion the page shows the three stills one under the other.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setVideo } from "./video-source";

const VERT = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";

const COMMON = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec4 fa,fb;uniform float p,t,za,zb;uniform vec2 r;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(q);q=q*2.03+7.1;a*=.5;}return s;}
vec3 shot(sampler2D s,vec2 u,vec4 f,float z){u=(u-.5)/z+.5;return texture2D(s,u*f.xy+f.zw).rgb;}
vec3 pa(vec2 u){return shot(A,u,fa,za);}
vec3 pb(vec2 u){return shot(B,u,fb,zb);}
`;
/** One cut per business. Each gets p from 0 (old shot) to 1 (new shot). */
const CUTS: Record<string, string> = {
  burn: `vec3 cut(){
 vec2 q=v*vec2(r.x/r.y,1.);
 float k=fbm(q*3.2+vec2(0.,-t*.22))*.62+fbm(q*11.+vec2(t*.1,-t*.7))*.16+v.y*.42;
 float d=k-mix(-.12,1.32,p);              // below 0: already burnt through to the next shot
 float heat=smoothstep(.22,0.,abs(d));
 vec2 w=v+vec2(fbm(q*9.+t*.9)-.48,fbm(q*9.-t*1.1)-.48)*.035*heat;
 vec3 a=pa(w),b=pb(w);
 a*=smoothstep(.0,.16,d);                 // the old frame chars before it goes
 vec3 c=mix(b,a,smoothstep(-.004,.006,d));
 float e=smoothstep(.05,0.,abs(d+.008)),core=smoothstep(.016,0.,abs(d+.004));
 c+=vec3(1.,.36,.07)*e*e*.95+vec3(1.,.82,.45)*core;
 float sp=n(vec2(q.x*70.,q.y*70.-t*9.));  // sparks just above the front
 return c+vec3(1.,.55,.16)*smoothstep(.93,1.,sp)*smoothstep(.2,.02,d)*step(0.,d)*1.6;
}`,
  // Air-conditioner vent: every slat turns on its own axis, lit from behind.
  slats: `vec3 cut(){
 float N=r.x>r.y?13.:17.,y=v.y*N,row=floor(y),f=fract(y);
 float th=clamp(p*1.75-(1.-row/N)*.75,0.,1.);th=th*th*(3.-2.*th)*3.14159;
 float c=abs(cos(th)),yy=(f-.5)/max(c,.001)+.5;
 vec2 u=vec2((v.x-.5)*(1.+.05*sin(th))+.5,(row+yy)/N);
 float g=exp(-pow((v.x-.36)*2.1,2.));
 vec3 back=vec3(1.,.74,.2)*(.12+.95*g)*sin(th)*(.75+.25*n(vec2(t*14.,row)));
 if(yy<0.||yy>1.)return back;
 vec3 k=th<1.5708?pa(u):pb(u);
 float edge=smoothstep(.12,0.,min(yy,1.-yy))*sin(th);
 return k*(.25+.75*c)+vec3(1.,.8,.4)*edge*.5*(.3+g);
}`,
  // The old frame is a door. It swings away and the light of the next room comes in.
  door: `vec3 cut(){
 float th=p*p*(3.-2.*p)*1.62,s=1.-v.x,c=cos(th),g=sin(th)*.75;
 float d=s/max(c-s*g,.0001),yy=(v.y-.5)*(1.+d*g)+.5;
 float open=smoothstep(0.,.9,p);
 vec3 room=pb((v-.5)*(1.06-.06*open)+.5)*mix(.35,1.,open);
 float free=c/(1.+g);
 room+=vec3(1.,.86,.62)*exp(-abs(s-free)*9.)*.55*(1.-open)*step(free,s);
 if(c-s*g<=0.||d>1.||yy<0.||yy>1.)return room;
 vec3 leaf=pa(vec2(1.-d,yy))*mix(1.,.28,sin(th));
 return leaf+vec3(1.,.86,.62)*smoothstep(.985,1.,d)*sin(th)*.9;
}`,
  // Morning light spreads through still water.
  light: `vec3 cut(){
 vec2 o=(v-vec2(.36,.56))*vec2(r.x/r.y,1.);
 float d=length(o),R=p*(length(vec2(r.x/r.y,1.))+.35)-.18,x=d-R;
 vec2 w=v+normalize(o+.0001)*sin(x*34.-t*2.)*exp(-abs(x)*6.)*.022*sin(p*3.14159);
 float m=smoothstep(.2,-.2,x+(fbm(o*3.+t*.12)-.48)*.22);
 return mix(pa(w),pb(w),m)+vec3(1.,.9,.74)*exp(-abs(x)*5.)*.42*sin(p*3.14159);
}`,
  // The next shot opens like a flower: four rings of petals, each a little later than the one outside it.
  petals: `vec3 cut(){
 vec2 q=(v-vec2(.38,.5))*vec2(r.x/r.y,1.);
 float a=atan(q.y,q.x),d=length(q),M=length(vec2(r.x/r.y,1.))*.8;
 vec3 c=pa(v);
 for(int i=0;i<4;i++){
  float fi=float(i),k=clamp(p*1.55-fi*.17,0.,1.);k=k*k*(3.-2.*k);
  float w=a*2.5+fi*.8+(1.-k)*1.3,R=k*M*1.42*(.72+.28*pow(abs(cos(w)),.6)),e=d-R;
  if(k<=0.)continue;
  if(e>0.){c*=mix(.62,1.,smoothstep(0.,.1,e));continue;}
  vec3 s=i==0?vec3(.72,.16,.30):i==1?vec3(.90,.45,.55):vec3(.98,.82,.84);
  float vein=n(vec2(w*9.,d*2.5));
  s*=.74+.2*vein+.16*smoothstep(-.32,0.,e)+.1*pow(abs(cos(w)),.5);
  c=i==3?pb(v):s;
 }
 return c;
}`,
  // A plane takes one long shaving off the old shot; it curls, and the next shot is the clean wood under it.
  plane: `vec3 cut(){
 float R=.085*min(1.,r.y/r.x*1.4)+.02,s=1.-v.x,f=mix(-R*1.3,1.+R*1.3,p)+(v.y-.5)*.05,d=s-f;
 vec3 c=d<0.?pb(v)*mix(.55,1.,smoothstep(-R,-R-.1,d)):pa(v)*mix(.5,1.,smoothstep(R,R+.14,d));
 if(abs(d)<R){
  float th=asin(d/R),w=f+R*(th+1.5708),g=fbm(vec2(w*5.,v.y*70.));
  vec3 wood=mix(vec3(.96,.80,.56),vec3(.80,.55,.31),g*1.1);
  c=wood*(.3+.82*max(0.,cos(th+.45)));
  c=mix(c,pa(vec2(1.-w,v.y))*1.15,.16)*smoothstep(R,R*.93,abs(d));
 }
 return c;
}`,
  // The picture is a wall of tiles: each one turns over, mortar at its back, and the next shot is on the other side.
  tiles: `vec3 cut(){
 float asp=r.x/r.y,N=asp>1.?5.:8.;
 vec2 g=vec2(floor(N*asp*(asp>1.?.62:1.)+.5),N),c=v*g,id=floor(c),f=fract(c);
 float late=((1.-id.x/g.x)*.62+(1.-id.y/g.y)*.38)*.62+h(id)*.1;
 float th=clamp(p*1.76-late,0.,1.);th=th*th*(3.-2.*th)*3.14159;
 float cs=cos(th),s=sin(th),w=max(abs(cs),.001),k=1.+.16*s*(f.x-.5)*sign(cs);
 float xx=(f.x-.5)/w+.5,yy=(f.y-.5)*k+.5;
 float comb=.5+.5*sin(v.y*r.y*.16+sin(v.x*9.)*1.2);
 vec3 mortar=vec3(.50,.47,.42)*(.55+.3*comb)*(.8+.3*fbm(v*30.));
 if(xx<0.||xx>1.||yy<0.||yy>1.)return mortar*(1.-.35*s);
 vec2 q=(id+vec2(xx,yy))/g;
 vec3 t3=th<1.5708?pa(q):pb(q);
 vec2 e=min(vec2(xx,yy),1.-vec2(xx,yy));
 float on=smoothstep(0.,.06,s);
 t3*=mix(1.,smoothstep(0.,.02,min(e.x,e.y)),on*.7);
 return t3*(.42+.58*abs(cs))+vec3(1.,.95,.86)*pow(s,6.)*.35*smoothstep(.5,.0,abs(xx-.35));
}`,
  // The house goes dark and a follow spot walks across the stage; the next shot is what it finds, until it fills the hall.
  spot: `vec3 cut(){
 float asp=r.x/r.y,k=smoothstep(0.,1.,p),w=smoothstep(.12,.72,p);
 vec2 c=vec2(mix(1.02,.36,w)+.05*sin(p*9.)*(1.-w),mix(.30,.52,w)),q=(v-c)*vec2(asp,1.);
 float R=mix(.17,.30,w)+pow(smoothstep(.58,1.,p),2.)*(asp+1.),d=length(q*vec2(1.,1.25));
 float inside=smoothstep(R,R*.86,d)*smoothstep(.04,.16,p);
 vec3 dark=mix(pa(v)*mix(1.,.05,smoothstep(0.,.24,p)),pb(v)*.05,smoothstep(.3,.7,p));
 vec2 s=vec2(.5*asp,1.25),e=c*vec2(asp,1.),x=v*vec2(asp,1.),ax=e-s;
 float along=clamp(dot(x-s,ax)/dot(ax,ax),0.,1.),off=length(x-s-ax*along);
 float beam=smoothstep(R*along+.012,R*along*.25,off)*smoothstep(1.,.55,dot(x-s,ax)/dot(ax,ax))*(1.-inside)*(1.-smoothstep(.55,.85,p))*smoothstep(.04,.2,p);
 float dust=.55+.75*fbm(x*4.+vec2(t*.12,-t*.07));
 vec3 lamp=vec3(1.,.90,.89);
 return mix(dark,pb(v)*mix(1.18,1.,k),inside)+lamp*(beam*.17*dust+smoothstep(R*1.16,R,d)*(1.-inside)*.10*(1.-smoothstep(.6,.9,p))*smoothstep(.04,.2,p));
}`,
  // The pole of a barber shop turns across the frame.
  stripes: `vec3 cut(){
 float asp=r.x/r.y,K=((1.-v.x)*asp+v.y*.55)/(asp+.55),F=p*1.62-.02,z=F-K;
 if(z<0.)return pa(v)*mix(.55,1.,smoothstep(0.,-.05,z));
 if(z>.6)return pb(v)*mix(.55,1.,smoothstep(.6,.66,z));
 float b=z/.6*4.,i=floor(b),x=fract(b);
 vec3 s=i==0.||i==3.?vec3(.95,.94,.90):i==1.?vec3(.78,.16,.19):vec3(.13,.14,.15);
 float e=smoothstep(0.,.03,x)*smoothstep(1.,.97,x);
 return s*(.72+.34*sin((v.x*.8+.15)*3.14159))*(.8+.2*e)*(.97+.03*n(v*r*.5));
}`,
  // A clap of chalk: the lens is hit, covered in dust, and the next shot is there when it settles.
  dust: `vec3 cut(){
 vec2 q=(v-vec2(.4,.5))*vec2(r.x/r.y,1.);
 float hit=exp(-p*16.)*step(.001,p)+exp(-abs(p-.55)*20.)*.5;
 vec2 w=(v-.5)*(1.-.07*hit)+.5+vec2(sin(t*71.),cos(t*83.))*.012*hit;
 float cover=smoothstep(0.,.42,p)*(1.-smoothstep(.55,1.,p));
 float cl=fbm(q*(2.6-1.1*p)+vec2(t*.05,-t*.1))*1.1+fbm(q*7.-t*.2)*.28;
 float k=clamp(cover*2.6-(1.15-cl)*1.5-length(q)*(1.-cover)*.9,0.,1.);
 vec3 c=p<.5?pa(w):pb(w);
 float gr=smoothstep(.965,1.,h(floor(v*r/2.)+floor(t*20.)))*cover;
 return mix(c,vec3(.93,.89,.84)*(.38+.72*cl),k)+gr*.5;
}`,
};
const MAIN = `
void main(){
 vec3 c=p<=.001?pa(v):p>=.999?pb(v):cut();
 c+=(h(v*r+fract(t)*91.)-.5)*.035;
 gl_FragColor=vec4(c,1.);
}`;

function film(root: HTMLElement) {
  const clips = root.dataset.film!.split(",");
  const canvas = root.querySelector("canvas")!;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true }) /* not opaque: Chromium cuts the bottom of an opaque canvas that lies under a fixed bar */;
  if (!gl) return;
  const tall = innerWidth / innerHeight < 0.9;
  const kind = tall ? "tall" : "wide";
  const [vw, vh] = tall ? [608, 1080] : [1280, 720];
  const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, COMMON + CUTS[root.dataset.cut!] + MAIN)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error("demo film", gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { A: u("A"), B: u("B"), fa: u("fa"), fb: u("fb"), p: u("p"), t: u("t"), za: u("za"), zb: u("zb"), r: u("r") };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const shots = clips.map((name) => {
    const base = `/videos/demo/${name}-${kind}`;
    const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto" });
    const still = Object.assign(new Image(), { src: `${base}.webp` });
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([33, 17, 11]));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { video, still, tex, painted: "", url: `${base}.mp4`, age: 0 };
  });
  const upload = (s: (typeof shots)[number]) => {
    const live = s.video.readyState >= 2;
    const key = live ? `v${s.video.currentTime}` : s.still.complete && s.still.naturalWidth ? "still" : "";
    if (!key || key === s.painted) return;
    s.painted = key;
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, live ? s.video : s.still);
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * d); canvas.height = Math.round(canvas.clientHeight * d);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  root.classList.add("is-live");                          // the canvas has no size before this
  addEventListener("resize", size); size();

  /* The film runs by itself inside one screen (Oded, 29.12.2026: less scrolling). The opening loops; a hall of chapters
     goes on until the visitor picks one. Each change is the cut of the trade. */
  const N = clips.length, acts = gsap.utils.toArray<HTMLElement>(".act", root), tabs = gsap.utils.toArray<HTMLElement>("[data-tab]", root);
  const hold = Number(root.dataset.hold ?? 3000), cutLength = tabs.length ? 1.15 : 1.35;
  const heads = (i: number) => acts[i].querySelectorAll("i > span"), more = (i: number) => acts[i].querySelectorAll("[data-more]");
  const st = { p: 0 };
  let cur = 0, next = 0, spent = 0, manual = false, held = false, paused = false, seen = false;
  const load = (i: number) => { const s = shots[i % N]; if (!s.video.dataset.file) void setVideo(s.video, s.url); };
  const mark = (i: number) => tabs.forEach((t, k) => { t.setAttribute("aria-pressed", String(k === i)); t.style.setProperty("--f", k === i && !manual ? "0" : k === i ? "1" : "0"); });
  const enter = (i: number, delay = 0) => {
    acts.forEach((x, k) => { x.toggleAttribute("inert", k !== i); x.style.visibility = k === i || k === cur ? "visible" : "hidden"; });
    gsap.fromTo(heads(i), { yPercent: 170 }, { yPercent: 0, duration: 0.95, stagger: 0.11, delay, ease: "power4.out", overwrite: true });
    if (more(i).length) gsap.fromTo(more(i), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09, delay: delay + 0.2, ease: "power3.out", overwrite: true });
  };
  const go = (i: number) => {
    i = (i + N) % N;
    if (i === cur || st.p > 0) return;
    next = i; spent = 0;
    load(i); mark(i);
    gsap.to(heads(cur), { yPercent: -170, duration: 0.5, stagger: 0.06, ease: "power3.in", overwrite: true });
    if (more(cur).length) gsap.to(more(cur), { autoAlpha: 0, y: -18, duration: 0.35, stagger: 0.03, overwrite: true });
    enter(i, cutLength * 0.62);
    gsap.fromTo(st, { p: 0.001 }, { p: 1, duration: cutLength, ease: "sine.inOut", onComplete: () => {
      shots[cur].video.pause();
      acts[cur].style.visibility = "hidden";
      cur = next; st.p = 0; load(cur + 1);
    } });
  };
  load(0);
  acts.forEach((x, i) => { if (i) { gsap.set(heads(i), { yPercent: 170 }); x.style.visibility = "hidden"; x.inert = true; } });
  mark(0);
  let started = false;
  const begin = () => { if (started) return; started = true; load(1); enter(0, tabs.length || window.self !== window.top ? 0.1 : 1.1); };
  tabs.forEach((t, i) => t.addEventListener("click", () => { manual = true; if (i === cur) mark(i); go(i); }));
  let x0 = 0, y0 = 0;
  const stage = root.querySelector<HTMLElement>(".film__stage")!;
  stage.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; });
  stage.addEventListener("pointerup", (e) => {
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - y0)) { manual = tabs.length > 0; go(cur + (dx > 0 ? 1 : -1)); }
  });
  if (tabs.length) {
    const words = root.querySelector<HTMLElement>("[data-hold-on]")!;
    words.addEventListener("pointerenter", (e) => { held = e.pointerType === "mouse"; });
    words.addEventListener("pointerleave", () => { held = false; });
  }

  const btn = root.querySelector<HTMLButtonElement>(".film__pause")!;
  btn.hidden = false;
  btn.addEventListener("click", () => { paused = !paused; btn.textContent = paused ? "להפעיל את הסרט" : "לעצור את הסרט"; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (e.intersectionRatio > 0.3) begin(); if (!seen) shots.forEach((s) => s.video.pause()); }, { threshold: [0, 0.35] }).observe(root);
  const fit = (z: WebGLUniformLocation | null) => {
    const c = canvas.width / canvas.height, i = vw / vh;
    const sx = c < i ? c / i : 1, sy = c < i ? 1 : i / c;
    gl.uniform4f(z, sx, sy, (1 - sx) * 0.42, (1 - sy) / 2);
  };
  let was = 0;
  gsap.ticker.add((time) => {
    const dt = Math.min(0.1, time - was);
    was = time;
    if (!seen || !started) return;
    const p = st.p;
    if (!p && !paused && !held && !manual) {
      spent += dt * 1000;
      tabs[cur]?.style.setProperty("--f", String(Math.min(1, spent / hold)));
      if (spent > hold) go(cur + 1);
    }
    shots.forEach((s, i) => {
      const need = !paused && (i === cur || (i === next && p > 0));
      if (need && s.video.paused && s.video.src) s.video.play().catch(() => {});
      if (!need && !s.video.paused) s.video.pause();
      if (need) s.age += dt; else if (i !== cur) s.age = 0;
    });
    upload(shots[cur]); if (p > 0) upload(shots[next]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shots[cur].tex); gl.uniform1i(U.A, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shots[p > 0 ? next : cur].tex); gl.uniform1i(U.B, 1);
    gl.activeTexture(gl.TEXTURE0);
    fit(U.fa); fit(U.fb);
    // every shot keeps moving in slowly for as long as it is on
    const zoom = (i: number) => 1.02 + 0.1 * (1 - Math.exp(-shots[i].age / 7));
    gl.uniform1f(U.za, zoom(cur)); gl.uniform1f(U.zb, zoom(next));
    gl.uniform1f(U.p, p); gl.uniform1f(U.t, paused ? 0 : time % 1000); gl.uniform2f(U.r, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}

/** Starts the film and the small shared motions. Returns false when the visitor asked for no motion. */
export function cinema(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  gsap.registerPlugin(ScrollTrigger);
  document.querySelectorAll<HTMLElement>(".film").forEach(film);
  // a sentence that lights up word by word as it is read
  document.querySelectorAll<HTMLElement>("[data-lit]").forEach((el) => {
    el.innerHTML = el.innerHTML.replace(/[^\s<>]+(?![^<]*>)/g, "<span>$&</span>");
    gsap.fromTo(el.querySelectorAll("span"), { opacity: 0.16 }, { opacity: 1, stagger: 0.05, ease: "none", scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 74%", scrub: 0.4 } });
  });
  gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => gsap.from(el, { yPercent: 40, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }));
  document.querySelectorAll<HTMLVideoElement>("video[data-src]").forEach((v) =>
    new IntersectionObserver(([e]) => { if (e.isIntersecting) setVideo(v, v.dataset.src!).then(() => v.play()).catch(() => {}); else v.pause(); }).observe(v));
  return true;
}

/** Swipe sideways inside a carousel. */
export function swipe(root: HTMLElement, go: (step: number) => void) {
  let x0 = 0;
  root.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  root.addEventListener("pointerup", (e) => { const d = e.clientX - x0; if (Math.abs(d) > 60) go(d > 0 ? 1 : -1); });
}
