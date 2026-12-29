// 이름을 이루는 블록들이 스크롤을 따라 흩어졌다가 작업 화면으로 다시 맞춰지는 무대.
// 블록의 위치와 회전은 모두 정점 셰이더에서 계산한다. CPU는 상태와 공, 파편만 넘긴다.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const play = window.play, root = document.documentElement;
if (play.dead) throw new Error("평평한 화면으로 이미 바뀜");
const WIDE = matchMedia("(min-width: 900px) and (min-height: 600px) and (min-aspect-ratio: 9/10) and (hover: hover)");
const steps = [...document.querySelectorAll("[data-step]")];
const FOV = 30, DIST = 120, VH = 2 * DIST * Math.tan(FOV * Math.PI / 360);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- 셰이더 ---------- */
const HEAD = /* glsl */`
attribute vec2 aF; attribute vec2 aI; attribute vec4 aR;
uniform float uT, uP, uLow; uniform vec2 uK, uF, uI, uRel, uCA, uCB; uniform mat4 uMA, uMB;
uniform sampler2D uTA, uTB, uChip; uniform vec4 uRip[6];
varying vec3 vL, vFace, vX, vY, vZ; varying vec2 vCell; varying float vE, vLit, vMid, vEdge;
mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
float chipAt(vec2 f){ vec2 c = vec2(f.x + 32., 15.5 - f.y); if (c.x < 0. || c.y < 0. || c.x >= 64. || c.y >= 32.) return 0.; return texelFetch(uChip, ivec2(c), 0).r; }
// k: 0 작업 화면, 1 이름이 놓인 바닥
vec4 seat(float k, out float lit) {
  lit = 0.;
  if (k < .5) return vec4(aI + .5 - uI * .5, 0., 1.);
  float h = 0.;
  for (int i = 0; i < 6; i++) { float age = uT - uRip[i].z, r = distance(aF, uRip[i].xy) - age * 26.; h += uRip[i].w * exp(-r * r / 9.) * exp(-age * 2.1) * step(0., age); }
  lit = chipAt(aF); return vec4(aF, mix(h, 3.4 + h * .3, lit), 1.);
}
vec3 place() {
  float la, lb; vec4 a = seat(uK.x, la), b = seat(uK.y, lb);
  float rise = max(uK.x, uK.y); // 바닥에서 화면으로 일어설 때만 1
  float wait = (aF.x / uF.x + .5) * .55 + (.5 - aF.y / uF.y) * .22 + aR.x * .03;
  float e = clamp(uP * 1.84 - wait, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
  float mid = sin(3.14159 * e), da = mix(.06, 3., uK.x), db = mix(.06, 3., uK.y);
  mat3 R = ry(3.14159 * e);
  a.z -= da * .5; b.z -= db * .5;
  vec3 c = mix((uMA * vec4(a.xyz, 1.)).xyz, (uMB * vec4(b.xyz, 1.)).xyz, e);
  c.z += mid * mix(2.2, 12., rise);
  mat3 M = mat3(uMA) * (1. - e) + mat3(uMB) * e; float sz = mix(a.w, b.w, e) * mix(1.015, .96, min(1., mid * 4.));
  vEdge = smoothstep(0., 14., min(uF.x * .5 - abs(aF.x), aF.y + uF.y * .5 + uLow)); vL = position; vFace = normal; vCell = aI; vE = e; vMid = mid; vLit = mix(la, lb, step(.5, e));
  vX = normalize(M * R[0]); vY = normalize(M * R[1]); vZ = normalize(M * R[2]);
  return M * (R * (position * vec3(sz, sz, mix(da, db, e) + mid * .7))) + c;
}`;
const FRAG = /* glsl */`
uniform vec2 uK, uI, uCA, uCB; uniform sampler2D uTA, uTB; uniform vec3 uBase, uLit, uBg;
varying vec3 vL, vFace, vX, vY, vZ; varying vec2 vCell; varying float vE, vLit, vMid, vEdge;
vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }`;

function patch(m, u, color) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + HEAD).replace("#include <begin_vertex>", color ? "vec3 transformed = spot;" : "vec3 transformed = place();");
    if (!color) return;
    s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 spot = place(); vec3 objectNormal = vX * vFace.x + vY * vFace.y + vZ * vFace.z;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + FRAG)
      .replace("#include <map_fragment>", /* glsl */`
        bool second = vE > .5; float kind = second ? uK.y : uK.x;
        vec2 f = vL.xy; if (second) f.x = -f.x; // 뒤집힌 뒤에는 뒷면이 앞이 된다
        vec2 at = ((vCell + .5 + f) / uI - .5) * (second ? uCB : uCA) + .5;
        vec3 raw = second ? texture2D(uTB, at).rgb : texture2D(uTA, at).rgb, pic = lin(raw);
        float calm = kind < .5 ? 1. - smoothstep(0., .22, vMid) : 0.;
        diffuseColor.rgb = kind < .5 ? pic : mix(uBase, uLit, step(.5, vLit));
        float up = second ? -vL.z : vL.z, side = 1. - abs(vFace.z);
        diffuseColor.rgb *= mix(1., mix(kind < .5 ? .4 : mix(.94, .5, step(.5, vLit)), 1., smoothstep(-.1, .5, up)), side);`)
      .replace("#include <colorspace_fragment>", /* glsl */`#include <colorspace_fragment>
        { vec2 q = abs((vCell + .5 + f) / uI - .5) * vec2(1.6, 1.); float d = length(max(q - vec2(.8, .5) + .03, 0.)) - .03; // 모서리 둥글리기
          if (kind > .5) gl_FragColor.rgb = mix(uBg, gl_FragColor.rgb, max(vEdge, max(vMid, vLit))); // 바닥 끝이 배경으로 스며들게
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(raw, uBg, smoothstep(-.0012, .0012, d)), calm); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = kind < .5 ? .85 : .38;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (kind < .5) material.specularColor = vec3(.01);")
      .replace("#include <normal_fragment_begin>", /* glsl */`#include <normal_fragment_begin>
        { float w = kind < .5 ? .05 : .11; vec3 q = smoothstep(.5 - w, .5, abs(vL)) * sign(vL) * (1. - abs(vFace));
          vec3 n = normalize(vFace + q * (kind < .5 ? .3 * (1. - calm) : .5 * vLit)); normal = normalize(mat3(viewMatrix) * (vX * n.x + vY * n.y + vZ * n.z)); }`);
  };
}

/* ---------- 무대 ---------- */
const canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 400);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
const sun = new THREE.DirectionalLight("#fffaf2", 1.75); sun.position.set(-70, 62, 74); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 72, bottom: -72, near: 10, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; sun.shadow.radius = 4;
scene.add(sun);
// 작업 화면 뒤에 깔리는 부드러운 그림자
const drop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uO: { value: 0 }, uC: { value: new THREE.Color("#1c1826") } },
  vertexShader: "varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec2 v; uniform float uO; uniform vec3 uC; void main(){ vec2 q = max(abs(v) - vec2(.42, .3), 0.) / vec2(.58, .7); float a = 1. - smoothstep(0., 1., length(q)); gl_FragColor = vec4(uC, a * a * uO); }" }));
drop.renderOrder = -1; scene.add(drop);

const px = new Float32Array(64 * 32), want = new Uint8Array(64 * 32), chip = new THREE.DataTexture(px, 64, 32, THREE.RedFormat, THREE.FloatType);
const blank = new THREE.DataTexture(new Uint8Array([200, 200, 205, 255]), 1, 1); blank.needsUpdate = true;
const U = {
  uT: { value: 0 }, uP: { value: 0 }, uLow: { value: 4 }, uK: { value: new THREE.Vector2(1, 0) }, uF: { value: new THREE.Vector2() }, uI: { value: new THREE.Vector2() }, uRel: { value: new THREE.Vector2() }, uCA: { value: new THREE.Vector2(1, 1) }, uCB: { value: new THREE.Vector2(1, 1) },
  uMA: { value: new THREE.Matrix4() }, uMB: { value: new THREE.Matrix4() }, uTA: { value: blank }, uTB: { value: blank }, uChip: { value: chip },
  uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uBase: { value: new THREE.Color("#b0afb8") }, uLit: { value: new THREE.Color("#e0245e") }, uBg: { value: new THREE.Vector3() },
};
const skin = new THREE.MeshStandardMaterial({ roughness: .42, metalness: 0 }), shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
patch(skin, U, true); patch(shade, U, false);
let tiles = null, size = "";
function build(aspect) {
  const portrait = aspect < .9, fc = portrait ? 80 : Math.ceil(clamp(aspect, 1.2, 2.6) * 78 / 2) * 2, fr = portrait ? 172 : 96;
  const key = fc + "x" + fr; if (key === size) return; size = key;
  // 바닥과 작업 화면이 같은 칸을 쓴다. 그래야 옆 칸은 언제나 옆 칸으로 남아 한 장처럼 움직인다
  const n = fc * fr, F = new Float32Array(n * 2), I = new Float32Array(n * 2), R = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) {
    const x = k % fc, y = Math.floor(k / fc);
    F[k * 2] = x - fc / 2 + .5; F[k * 2 + 1] = y - fr / 2 + .5 - (portrait ? 18 : 4);
    I[k * 2] = x; I[k * 2 + 1] = y;
    for (let j = 0; j < 4; j++) R[k * 4 + j] = Math.random();
  }
  const box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.attributes = { ...box.attributes }; g.instanceCount = n;
  g.setAttribute("aF", new THREE.InstancedBufferAttribute(F, 2)); g.setAttribute("aI", new THREE.InstancedBufferAttribute(I, 2)); g.setAttribute("aR", new THREE.InstancedBufferAttribute(R, 4));
  if (tiles) { tiles.geometry.dispose(); tiles.geometry = g; } else { tiles = new THREE.Mesh(g, skin); tiles.customDepthMaterial = shade; tiles.frustumCulled = false; tiles.castShadow = tiles.receiveShadow = true; scene.add(tiles); }
  U.uF.value.set(fc, fr); U.uLow.value = portrait ? 18 : 4; U.uI.value.set(fc, fr);
}

/* 공, 막대, 파편: 이름 판 위에 얹힌 진짜 물체 */
const board = new THREE.Group(); board.matrixAutoUpdate = false; scene.add(board);
const gloss = new THREE.MeshPhysicalMaterial({ color: "#161314", roughness: .18, clearcoat: 1 });
const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), gloss), bat = new THREE.Mesh(new RoundedBoxGeometry(8, 1.5, 3, 4, .6), gloss);
for (const m of [ball, bat]) { m.castShadow = m.receiveShadow = true; board.add(m); }
const BITS = 260, bits = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, .1), new THREE.MeshStandardMaterial({ color: "#e0245e", roughness: .4 }), BITS); bits.castShadow = true; bits.frustumCulled = false; board.add(bits);
const chunk = Array.from({ length: BITS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1 })); let nextBit = 0, nextRip = 0;
const tmp = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < BITS; i++) bits.setMatrixAt(i, none);
function ripple(x, y, a) { U.uRip.value[nextRip++ % 6].set(x, y, U.uT.value, a); }
function burst(x, y) {
  for (let i = 0; i < 5; i++) { const c = chunk[nextBit++ % BITS]; c.life = 1.6 + Math.random() * .8; c.s = .3 + Math.random() * .45; c.p.set(x + Math.random() - .5, y + Math.random() - .5, 3); c.v.set((Math.random() - .5) * 26, (Math.random() - .2) * 22, 14 + Math.random() * 22); c.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); }
}

/* ---------- 장면 목록 ---------- */
// 장면 하나 = 블록들이 이룰 모양 하나. 소개는 스크롤로, 목록과 작업 화면은 고른 것에 따라 넘어간다.
const loader = new THREE.TextureLoader(), pics = new Map();
const make = (o) => ({ kind: 0, top: 0, m: new THREE.Matrix4(), ...o });
const S = steps.map((el, i) => make({ el, i, kind: el.dataset.step === "name" ? 1 : 0, img: el.dataset.img }));
const pages = {}, lists = { portfolio: [], play: [] }; let active = { portfolio: 0, play: 0 };
for (const a of document.querySelectorAll(".project")) pages[a.id] = make({ page: true, el: a.querySelector(".head"), img: a.dataset.img });
for (const [name, sel] of [["portfolio", ".works > li"], ["play", "#view-play .cards > li"]]) document.querySelectorAll(sel).forEach((li, k) => {
  const p = pages[li.querySelector("a").hash?.slice(1)], t = S.find((s) => s.el.querySelector?.("a")?.getAttribute("href") === li.querySelector("a").getAttribute("href"));
  lists[name].push(make({ list: true, el: li, img: p?.img ?? t?.img ?? li.querySelector("img").getAttribute("src") }));
  let wait; const pick = () => { active[name] = k; mark(name); }; li.addEventListener("pointerenter", () => { wait = setTimeout(pick, 70); }); li.addEventListener("pointerleave", () => clearTimeout(wait)); li.addEventListener("focusin", pick);
});
function mark(name) { lists[name].forEach((s, k) => s.el.classList.toggle("on", k === active[name])); }
mark("portfolio"); mark("play");
const tries = {};
function pic(url) {
  if (!pics.has(url)) { const e = { tex: null, cover: new THREE.Vector2(1, 1) }; pics.set(url, e); loader.load(url, (t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; const q = t.image.width / t.image.height / 1.6; e.cover.set(q > 1 ? 1 / q : 1, q > 1 ? 1 : q); e.tex = t; dirty = true; }, undefined, () => { if ((tries[url] = (tries[url] ?? 0) + 1) < 4) setTimeout(() => pics.delete(url), 3000 * tries[url]); else root.classList.add("no-pic"); }); }
  return pics.get(url);
}
function load(s) { if (s && !s.kind) s.pic = pic(s.img); }
const tour = document.querySelector(".tour");
let W = 0, H = 0, aspect = 1, VW = 1, dirty = true, ratio = Math.min(devicePixelRatio || 1, 2);
const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), sc = new THREE.Vector3();
const wall = () => Math.min(VW * (1 - 2 * Math.max(.05, (W - 1480) / 2 / W)) * .59, VH * .74 * 1.6);
let lift = 0; // 무대가 페이지와 함께 올라간 만큼
function pose(s) {
  const tall = aspect < .9;
  if (s.kind) { // 이름 판: 비스듬히 내려다본 바닥
    const k = tall ? VW / 74 : Math.min(VW / 88, VH / 47);
    eul.set(-.52, 0, 0); pos.set(0, tall ? VH * .17 : VH * .12, 0); sc.setScalar(k);
  } else { // 작업 화면: 어느 페이지에서나 같은 자리에 정면으로 선다
    const side = Math.max(.05, (W - 1480) / 2 / W), w = tall ? VW * .9 : wall(), k = w / U.uI.value.x, ky = w / 1.6 / U.uI.value.y;
    eul.set(0, 0, 0); pos.set(tall ? 0 : VW * (.5 - side) - w * .5, tall ? VH * .19 : 0, 0); sc.set(k, ky, Math.min(k, ky));
  }
  pos.y += (s.kind && free ? Math.min(scrollY, S[0].top) / H : lift) * VH; // 첫 화면이 화면보다 길면 이름도 같이 올라간다
  return s.m.compose(pos, quat.setFromEuler(eul), sc);
}
function layout() {
  const w = innerWidth, h = canvas.clientHeight || innerHeight; if (!w || !h || play.dead) return;
  const turned = W && (w < h) !== (W < H), here = f;
  if (w !== W || h !== H) { W = w; H = h; aspect = w / h; VW = VH * aspect; camera.aspect = aspect; camera.position.z = DIST; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); build(aspect); }
  if (play.view === "about") { S[0].top = Math.max(0, S[0].el.offsetHeight - h); const r = tour.getBoundingClientRect(), n = S.length - 1; for (let i = 1; i <= n; i++) S[i].top = r.top + scrollY + (r.height - h) * (i - 1) / (n - 1); }
  for (const k in pages) pages[k].h = pages[k].el.offsetHeight;
  if (turned && free && here > .5) { f = here; scrollTo(0, S[Math.round(here)].top); } // 폰을 돌려도 보던 작업에 머문다
  dirty = true;
  // 화면 아래에 붙는 설명의 자리
  if (tiles) { const w = wall(); root.style.setProperty("--wall", `${(w / VW * 100).toFixed(2)}vw`); root.style.setProperty("--under", `${(50 + w / 1.6 / VH * 50).toFixed(2)}svh`); }
}

/* ---------- 입력 ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), o = new THREE.Vector3(), d = new THREE.Vector3();
function onBoard(x, y, m) { // 화면 좌표를 기울어진 판 위의 칸으로
  ray.setFromCamera(ndc.set(x, y), camera); inv.copy(m).invert(); o.copy(ray.ray.origin).applyMatrix4(inv); d.copy(ray.ray.direction).transformDirection(inv);
  const t = (2 - o.z) / d.z; return [o.x + d.x * t, o.y + d.y * t];
}
play.toChip = (e) => onBoard(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2, S[0].m)[0] + 32;

/* ---------- 그리기 ---------- */
let f = 0, last = 0, slow = 0, frames = 0, fresh = true, on = true, ready = false; const bs = new THREE.Vector3(0, 0, 0), seen = new THREE.Vector3(), BG = new THREE.Color("#e2e1e6"); scene.background = BG; U.uBg.value.set(226 / 255, 225 / 255, 230 / 255); let shownBall = 0;
function target() {
  const y = scrollY; let i = 0; while (i < S.length - 2 && y >= S[i + 1].top) i++;
  return i + clamp((y - S[i].top) / Math.max(1, S[i + 1].top - S[i].top));
}
let from = S[0], to = S[0], p = 1, free = true; // free: 소개 화면에서 스크롤을 따라가는 중
function wanted() { // 지금 화면이 원하는 장면. 무대가 필요 없으면 null
  if (play.view === "about") return scrollY < S[S.length - 1].top + H ? S[Math.round(f)] : null;
  if (!WIDE.matches) return null;
  const s = pages[play.page] ?? (lists[play.view] ? lists[play.view][active[play.view]] : null);
  return s && scrollY < H * 1.3 ? s : null;
}
function direct(dt) {
  const goal = target(); if (play.view === "about") { f += (goal - f) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - f) < .0005 || !free) f = goal; }
  const t = wanted(); if (!t) return false;
  if (play.view === "about" && (free || (to === t && p >= 1))) {
    free = true; const i = Math.min(Math.floor(f), S.length - 2); from = S[i]; to = S[i + 1]; p = clamp((f - i - .2) / .6); return true;
  }
  if (free) { free = false; if (p < .5) to = from; from = to; p = 1; }
  if (to !== t && (p >= 1 || t.page)) { if (p >= .5) from = to; to = t; p = 0; }
  p = Math.min(1, p + dt * (to === t ? (from.kind || to.kind ? .85 : 1.25) : 5));
  return true;
}
let pace = 0;
function board3d(dt) {
  const held = play.paused, real = held ? 0 : dt; if (held) dt = 1; // 멈춘 동안에는 기계 상태만 그대로 보여 준다
  const vm = play.vm, bx = vm.v[3], by = vm.v[4], alive = by < 32;
  let changed = 0;
  for (let k = 0; k < 2048; k++) {
    const x = k & 63, y = k >> 6, v = y < 27 && vm.px[k] && !(x === bx && y === by) ? 1 : 0;
    if (v !== want[k]) { if (!v && !fresh && !held && changed++ < 40) { burst(x - 31.5, 15.5 - y); if (changed < 3) ripple(x - 31.5, 15.5 - y, 1.5); } want[k] = v; }
    px[k] += (v - px[k]) * Math.min(1, dt * (v ? 9 : 16));
  }
  fresh = false; chip.needsUpdate = true;
  o.set(bx - 31.5, 15.5 - by, 2); if (!o.equals(seen)) { seen.copy(o); pace = bs.distanceTo(o) * 60 / (vm.v[13] || 2); } // 다음 걸음까지 쉬는 프레임 수(VD)에 딱 맞춰 따라가서 막대에 닿는 순간이 어긋나지 않게
  const gap = bs.distanceTo(o); if (gap > 5 || gap <= pace * dt) bs.copy(o); else bs.lerp(o, pace * dt / gap); ball.position.copy(bs); ball.position.z = 1.9; ball.visible = alive;
  bat.position.x += (vm.v[2] - 28 - bat.position.x) * (1 - Math.exp(-dt * 30)); bat.position.y = 15.5 - 29.5; bat.position.z = 1.4;
  for (let i = 0; i < BITS; i++) { const c = chunk[i]; if (c.life <= 0 || !real) continue; c.life = Math.min(c.life, play.playing ? 9 : .5) - dt; c.v.z -= 62 * dt; c.v.y -= 10 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt); if (c.p.z < .6 && c.v.z < 0) { c.p.z = .6; c.v.z *= -.42; c.v.x *= .7; c.v.y *= .7; c.w.multiplyScalar(.6); }
    if (c.life <= 0) bits.setMatrixAt(i, none); else { tmp.position.copy(c.p); tmp.rotation.set(c.r.x, c.r.y, c.r.z); tmp.scale.setScalar(c.s * Math.min(1, c.life * 2)); tmp.updateMatrix(); bits.setMatrixAt(i, tmp.matrix); } }
  bits.instanceMatrix.needsUpdate = true;
}
let page = "", still = "", drawn = 0, busy = false;
function open() { // 첫 그림이 준비되면 평평한 화면에서 넘어온다. 이미 읽고 있었다면 그대로 둔다
  ready = true;
  if (!root.classList.contains("gl")) { if (scrollY > 60) return play.flat(); root.classList.add("gl"); requestAnimationFrame(layout); }
  play.gl = true; root.classList.remove("gl-wait"); root.classList.add("gl-on");
}
const off = new AbortController(); let stopped = false;
function stop() {
  if (stopped) return; stopped = true; off.abort(); watch.disconnect();
  for (const s of S) s.el.removeAttribute("style");
  for (const e of pics.values()) e.tex?.dispose();
  scene.environment?.dispose(); tiles?.geometry.dispose(); renderer.dispose(); canvas.style.visibility = "hidden"; delete window.stage;
}
play.stop = stop;
function render(t) {
  if (play.dead) return stop();
  requestAnimationFrame(render);
  if (page !== play.view + play.page) { page = play.view + play.page; layout(); } // 화면이 바뀌면 자리부터 다시 잰다
  const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
  const show = !!W && !document.hidden && direct(dt); if (show !== on) { on = show; canvas.style.visibility = on ? "" : "hidden"; }
  const about = play.view === "about", end = S[S.length - 1].top; lift = Math.max(0, about ? scrollY - end : scrollY) / H;
  root.classList.toggle("lifted", lift > .01 || about && scrollY > 8);
  root.classList.toggle("past", !on || (about ? scrollY > end + H * .85 : scrollY > (pages[play.page]?.h || H) - 90));
  if (!on) { if (!ready) open(); return; }
  const a = from, b = to;
  load(a); load(b); if (free) load(S[b.i + 1]); else lists[play.view]?.forEach(load);
  if (!play.paused) U.uT.value += dt; U.uP.value = p; U.uK.value.set(a.kind, b.kind);
  U.uMA.value.copy(pose(a)); U.uMB.value.copy(pose(b));
  U.uTA.value = a.pic?.tex ?? blank; U.uTB.value = b.pic?.tex ?? blank; if (a.pic) U.uCA.value.copy(a.pic.cover); if (b.pic) U.uCB.value.copy(b.pic.cover);
  const q = a === S[0] ? p : b === S[0] ? 1 - p : 1; board.visible = play.board = q < .9; shownBall += ((play.playing && q < .02 ? 1 : 0) - shownBall) * (1 - Math.exp(-dt * 9));
  if (board.visible) { board.matrix.copy(S[0].m); board3d(dt); const s = shownBall < .01 ? 0 : shownBall; ball.scale.setScalar(s); bat.scale.setScalar(s); ball.visible &&= s > 0; bat.visible = s > 0; }
  { // 화면 뒤에 깔리는 그림자
    const q = (a.kind ? 0 : 1 - p) + (b.kind ? 0 : p), e = clamp(q * 2 - 1); drop.visible = e > .001; drop.material.uniforms.uO.value = e * .34;
    const w = b.kind ? a : b; w.m.decompose(drop.position, drop.quaternion, sc); const g = sc.x * U.uI.value.x; drop.scale.set(g * 1.3, g / 1.6 * 1.42, 1); drop.position.y -= g * .05; drop.position.z = -14; }
  root.style.setProperty("--hero", (free ? clamp(1 - (scrollY - S[0].top) / H * 2.6) : 1).toFixed(3));
  if (about) for (const s of S) if (s.i) { const d = s.i - f, k = clamp((.5 - Math.abs(d)) * 7); s.el.style.opacity = k.toFixed(3); s.el.style.translate = `0 ${(d * 60).toFixed(1)}px`; s.el.style.pointerEvents = k > .5 ? "auto" : "none"; }
  // 움직이는 것이 없으면 다시 그리지 않는다
  const now = [f, p, play.paused && board.visible && play.vm.v.join("."), scrollY < S[0].top && scrollY, a.pic?.tex?.id, b.pic?.tex?.id, lift, W, H, a.img, b.img, a.kind, b.kind, shownBall.toFixed(3)].join();
  const alive = board.visible && (play.playing && !play.paused || px.some((v, k) => Math.abs(v - want[k]) > .002));
  if (alive || dirty || now !== still || !ready || chunk.some((c) => c.life > 0) && board.visible && !play.paused) { renderer.render(scene, camera); drawn++; busy = true; } else busy = false; still = now; dirty = false;
  if (!ready) open();
  // 느린 기기에서는 해상도부터, 그다음 그림자를 줄인다
  if (busy && ++frames > 40 && !lock) { slow += dt > .026 ? 1 : -.4; slow = Math.max(0, slow); if (slow > 24) { slow = 0; frames = 0; dirty = true; if (ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); } else if (sun.castShadow) { sun.castShadow = false; } else if (ratio > .7) { ratio = .7; renderer.setPixelRatio(ratio); } } }
}
for (const s of S) if (s.i) s.el.addEventListener("focusin", () => { if (!play.dead && Math.abs(f - s.i) > .3) scrollTo(0, s.top); });
const lock = new URLSearchParams(location.search).get("q") === "high";
canvas.addEventListener("webglcontextlost", () => play.flat());
addEventListener("resize", layout, { signal: off.signal }); addEventListener("load", layout, { signal: off.signal }); const watch = new ResizeObserver(layout); watch.observe(document.getElementById("view-about"));
layout(); f = target(); if (play.view === "about") { from = S[0]; to = S[1]; } else { free = false; } await renderer.compileAsync(scene, camera); if (play.dead) stop(); else requestAnimationFrame(render);
if (!play.dead) window.stage = { S, U, get f() { return f; }, get p() { return p; }, get drawn() { return drawn; }, set f(v) { f = v; }, renderer };
