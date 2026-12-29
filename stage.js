// 이름을 이루는 블록들이 스크롤을 따라 흩어졌다가 작업 화면으로 다시 맞춰지는 무대.
// 블록의 위치와 회전은 모두 정점 셰이더에서 계산한다. CPU는 상태와 공, 파편만 넘긴다.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const play = window.play, root = document.documentElement;
const steps = [...document.querySelectorAll("[data-step]")];
const FOV = 30, DIST = 120, VH = 2 * DIST * Math.tan(FOV * Math.PI / 360);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- 셰이더 ---------- */
const HEAD = /* glsl */`
attribute vec2 aF; attribute vec2 aI; attribute vec4 aR;
uniform float uT, uP, uSide, uQuiet; uniform vec2 uK, uF, uI, uRel, uCA, uCB; uniform mat4 uMA, uMB;
uniform sampler2D uTA, uTB, uChip; uniform vec3 uPtr; uniform vec4 uRip[6];
varying vec3 vL, vFace, vX, vY, vZ; varying vec2 vCell; varying float vE, vLit, vRest;
mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
float chipAt(vec2 f){ vec2 c = vec2(f.x + 32., 15.5 - f.y); if (c.x < 0. || c.y < 0. || c.x >= 64. || c.y >= 32.) return 0.; return texelFetch(uChip, ivec2(c), 0).r; }
// k: 0 작업 화면, 1 이름이 적힌 바닥, 2 화면 밖
vec4 seat(float k, sampler2D t, vec2 cov, float rel, vec2 ptr, out float lit) {
  lit = 0.;
  if (k < .5) {
    if (aI.y >= uI.y) return vec4(0.);
    vec3 c = textureLod(t, ((aI + .5) / uI - .5) * cov + .5, 2.).rgb; float d = distance(aI + .5, ptr);
    return vec4(aI + .5 - uI * .5, dot(c, vec3(.3, .5, .2)) * rel + 5. * exp(-d * d / 60.), 1.);
  }
  float h = .35 * sin(aF.x * .11 + uT * .55) * cos(aF.y * .13 - uT * .4) + aR.y * .22;
  if (k > 1.5) return vec4(aF.x * 1.3, aF.y - 120. - 80. * aR.x, h, .94);
  for (int i = 0; i < 6; i++) { float age = uT - uRip[i].z, r = distance(aF, uRip[i].xy) - age * 26.; h += uRip[i].w * exp(-r * r / 9.) * exp(-age * 2.1) * step(0., age); }
  float d = distance(aF, ptr); h += 1.4 * exp(-d * d / 40.);
  h *= mix(.12, 1., smoothstep(uQuiet - 7., uQuiet, aF.y)); lit = chipAt(aF); h = mix(h, 3.4 + h * .3, lit);
  return vec4(aF, h, 1.);
}
vec3 place() {
  float la, lb; vec4 a = seat(uK.x, uTA, uCA, uRel.x, uPtr.xy, la), b = seat(uK.y, uTB, uCB, uRel.y, uPtr.xy, lb);
  float wait = (aF.x / uF.x * uSide + .5) * .5 + (.5 - aF.y / uF.y) * .16 + aR.x * .06;
  float e = clamp(uP * 1.72 - wait, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
  float mid = sin(3.14159 * e), dp = 3.;
  mat3 R = ry(mid * (aR.z - .5) * .7) * rx(3.14159 * e);
  a.z -= dp * .5; b.z -= dp * .5;
  vec3 pa = (uMA * vec4(a.xyz, 1.)).xyz, pb = (uMB * vec4(b.xyz, 1.)).xyz, c = mix(pa, pb, e);
  c += mid * vec3(sin(c.y * .07 + uT * .3) * 7., sin(c.x * .06 + 1. - uT * .25) * 11., 9. + 9. * sin(c.x * .05 + c.y * .04) + aR.z * 7.);
  mat3 M = mat3(uMA) * (1. - e) + mat3(uMB) * e; float sz = mix(a.w, b.w, e);
  vL = position; vFace = normal; vCell = aI; vE = e; vLit = mix(la, lb, step(.5, e)); vRest = smoothstep(uQuiet - 7., uQuiet, aF.y);
  vX = normalize(M * R[0]); vY = normalize(M * R[1]); vZ = normalize(M * R[2]);
  return M * (R * (position * vec3(sz, sz, dp * min(1., sz * 2.)))) + c;
}`;
const FRAG = /* glsl */`
uniform vec2 uK, uI, uCA, uCB; uniform sampler2D uTA, uTB; uniform vec3 uBase, uLit;
varying vec3 vL, vFace, vX, vY, vZ; varying vec2 vCell; varying float vE, vLit, vRest;
vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }`;

function patch(m, u, color) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + HEAD).replace("#include <begin_vertex>", "vec3 transformed = place();");
    if (!color) return;
    s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "place(); vec3 objectNormal = vX * vFace.x + vY * vFace.y + vZ * vFace.z;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + FRAG)
      .replace("#include <map_fragment>", /* glsl */`
        bool second = vE > .5; float kind = second ? uK.y : uK.x;
        vec2 f = vL.xy; if (second) f.y = -f.y; // 뒤집힌 뒤에는 뒷면이 앞이 된다
        vec2 at = ((vCell + .5 + f) / uI - .5) * (second ? uCB : uCA) + .5;
        vec3 pic = lin(second ? texture2D(uTB, at).rgb : texture2D(uTA, at).rgb);
        diffuseColor.rgb = kind < .5 ? pic : mix(uBase, uLit, step(.5, vLit));
        float up = second ? -vL.z : vL.z, side = 1. - abs(vFace.z);
        diffuseColor.rgb *= mix(1., mix(kind < .5 ? .4 : mix(.72, .5, step(.5, vLit)), 1., smoothstep(-.1, .5, up)), side);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = kind < .5 ? .85 : .38;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (kind < .5) material.specularColor = vec3(.01);")
      .replace("#include <normal_fragment_begin>", /* glsl */`#include <normal_fragment_begin>
        { float w = kind < .5 ? .05 : .11; vec3 q = smoothstep(.5 - w, .5, abs(vL)) * sign(vL) * (1. - abs(vFace));
          vec3 n = normalize(vFace + q * (kind < .5 ? .28 : mix(.18, .6, vRest))); normal = normalize(mat3(viewMatrix) * (vX * n.x + vY * n.y + vZ * n.z)); }`);
  };
}

/* ---------- 무대 ---------- */
const canvas = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 400);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
const sun = new THREE.DirectionalLight("#fffaf2", 1.75); sun.position.set(-70, 62, 74); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 72, bottom: -72, near: 10, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; sun.shadow.radius = 4;
scene.add(sun);
// 작업 화면 뒤에 깔리는 부드러운 그림자
const drop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uO: { value: 0 }, uC: { value: new THREE.Color() } },
  vertexShader: "varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec2 v; uniform float uO; uniform vec3 uC; void main(){ vec2 q = max(abs(v) - vec2(.42, .3), 0.) / vec2(.58, .7); float a = 1. - smoothstep(0., 1., length(q)); gl_FragColor = vec4(uC, a * a * uO); }" }));
drop.renderOrder = -1; scene.add(drop);

const px = new Float32Array(64 * 32), want = new Uint8Array(64 * 32), chip = new THREE.DataTexture(px, 64, 32, THREE.RedFormat, THREE.FloatType);
const blank = new THREE.DataTexture(new Uint8Array([200, 200, 205, 255]), 1, 1); blank.needsUpdate = true;
const U = {
  uT: { value: 0 }, uP: { value: 0 }, uSide: { value: 1 }, uQuiet: { value: -15 }, uK: { value: new THREE.Vector2(1, 0) }, uF: { value: new THREE.Vector2() }, uI: { value: new THREE.Vector2() }, uRel: { value: new THREE.Vector2() }, uCA: { value: new THREE.Vector2(1, 1) }, uCB: { value: new THREE.Vector2(1, 1) },
  uMA: { value: new THREE.Matrix4() }, uMB: { value: new THREE.Matrix4() }, uTA: { value: blank }, uTB: { value: blank }, uChip: { value: chip }, uPtr: { value: new THREE.Vector3(999, 999, 0) },
  uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uBase: { value: new THREE.Color("#b0afb8") }, uLit: { value: new THREE.Color("#e0245e") },
};
const skin = new THREE.MeshStandardMaterial({ roughness: .42, metalness: 0 }), shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
patch(skin, U, true); patch(shade, U, false);
let tiles = null, size = "";
function build(aspect) {
  const portrait = aspect < .9, fc = portrait ? 80 : Math.ceil(clamp(aspect, 1.2, 2.6) * 78 / 2) * 2, fr = portrait ? 172 : 96;
  const key = fc + "x" + fr; if (key === size) return; size = key;
  const n = fc * fr, ir = Math.floor(Math.sqrt(n / 1.6)), ic = Math.ceil(n / ir), F = new Float32Array(n * 2), I = new Float32Array(n * 2), R = new Float32Array(n * 4);
  const rows = Math.floor(n / ic);
  for (let k = 0; k < n; k++) {
    const x = k % fc, y = Math.floor(k / fc);
    F[k * 2] = x - fc / 2 + .5; F[k * 2 + 1] = y - fr / 2 + .5 - (portrait ? 18 : 4);
    // 화면으로 모일 때도 원래 있던 쪽에서 오도록 비율로 자리를 정한다
    I[k * 2] = k % ic; I[k * 2 + 1] = Math.floor(k / ic);
    for (let j = 0; j < 4; j++) R[k * 4 + j] = Math.random();
  }
  const box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = box.index; g.attributes = { ...box.attributes }; g.instanceCount = n;
  g.setAttribute("aF", new THREE.InstancedBufferAttribute(F, 2)); g.setAttribute("aI", new THREE.InstancedBufferAttribute(I, 2)); g.setAttribute("aR", new THREE.InstancedBufferAttribute(R, 4));
  if (tiles) { tiles.geometry.dispose(); tiles.geometry = g; } else { tiles = new THREE.Mesh(g, skin); tiles.customDepthMaterial = shade; tiles.frustumCulled = false; tiles.castShadow = tiles.receiveShadow = true; scene.add(tiles); }
  U.uF.value.set(fc, fr); U.uI.value.set(ic, rows);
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
const luma = (c) => { const n = new THREE.Color(c); return n.r * .3 + n.g * .59 + n.b * .11; };
const make = (o) => ({ kind: 0, side: 1, rel: 2.2, at: "tour", video: null, live: null, top: 0, m: new THREE.Matrix4(), ...o, bg: new THREE.Color(o.bg), dark: o.dark ?? luma(o.bg) < .3 });
const S = steps.map((el, i) => make({ el, i, kind: el.dataset.step === "name" ? 1 : el.dataset.step === "end" ? 2 : 0, bg: el.dataset.bg, dark: el.dataset.fg === "light", side: i % 2 ? 1 : -1, img: el.dataset.img, clip: el.dataset.video }));
const away = make({ kind: 2, bg: "#ffffff", dark: false });
const pages = {}, lists = { portfolio: [], play: [] }; let active = { portfolio: 0, play: 0 };
for (const a of document.querySelectorAll(".project")) pages[a.id] = make({ at: "page", el: a.querySelector(".head"), img: a.dataset.img, bg: a.style.getPropertyValue("--c").trim() });
for (const [name, sel] of [["portfolio", ".works > li"], ["play", "#view-play .cards > li"]]) document.querySelectorAll(sel).forEach((li, k) => {
  const p = pages[li.querySelector("a").hash?.slice(1)], t = S.find((s) => s.el.querySelector?.("a")?.getAttribute("href") === li.querySelector("a").getAttribute("href"));
  lists[name].push(make({ at: "list", el: li, img: p?.img ?? t?.img ?? li.querySelector("img").getAttribute("src"), bg: "#" + (p ?? t ?? { bg: new THREE.Color("#2b2420") }).bg.getHexString() }));
  const pick = () => { active[name] = k; mark(name); }; li.addEventListener("pointerenter", pick); li.addEventListener("focusin", pick);
});
function mark(name) { lists[name].forEach((s, k) => s.el.classList.toggle("on", k === active[name])); }
mark("portfolio"); mark("play");
function pic(url) {
  if (!pics.has(url)) { const e = { tex: null, cover: new THREE.Vector2(1, 1) }; pics.set(url, e); loader.load(url, (t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; const q = t.image.width / t.image.height / 1.6; e.cover.set(q > 1 ? 1 / q : 1, q > 1 ? 1 : q); e.tex = t; }); }
  return pics.get(url);
}
function load(s) {
  if (!s || s.kind || s.pic) return;
  s.pic = pic(s.img);
  if (s.clip && !navigator.connection?.saveData) {
    const v = s.video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto", src: s.clip });
    v.addEventListener("playing", () => { if (s.live) return; const t = new THREE.VideoTexture(v), q = v.videoWidth / v.videoHeight / 1.6; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; s.live = { tex: t, cover: new THREE.Vector2(q > 1 ? 1 / q : 1, q > 1 ? 1 : q) }; });
    v.addEventListener("error", () => { s.video = s.live = null; });
  }
}
const face = (s) => s.live ?? s.pic;
let W = 0, H = 0, aspect = 1, VW = 1, dirty = true, ratio = Math.min(devicePixelRatio || 1, 2);
const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), sc = new THREE.Vector3();
function pose(s, sway) {
  const tall = aspect < .9;
  if (s.kind) { // 이름 판: 위쪽이 멀어지게 눕혀 블록 옆면과 그림자가 보이게 한다
    const k = tall ? VW / 70 : Math.min(VW / 82, VH / 47);
    eul.set(-.5 + sway.y * .05, sway.x * .07, 0); pos.set(0, tall ? VH * .17 : VH * .13, 0); sc.setScalar(k);
  } else if (s.at !== "tour") { // 목록과 작업 화면: 오른쪽에 서서 페이지와 함께 올라간다
    const w = Math.min(VW * .5, VH * .8 * 1.6), k = w / U.uI.value.x;
    eul.set(.05 + sway.y * .1, -.32 + sway.x * .14, .012); pos.set(VW * .5 - Math.max(VW * .045, (VW - 122) / 2) - w * .5, scrollY / H * VH, 0); sc.setScalar(k);
  } else {
    const w = tall ? VW * .86 : Math.min(VW * .55, VH * .84 * 1.6), k = w / U.uI.value.x;
    eul.set(.05 + sway.y * .1, -s.side * (tall ? .16 : .34) + sway.x * .14, s.side * .015);
    pos.set(tall ? 0 : s.side * (VW * .5 - Math.max(VW * .05, (VW - 116) / 2) - w * .5), tall ? VH * .17 : 0, 0); sc.setScalar(k);
  }
  return s.m.compose(pos, quat.setFromEuler(eul), sc);
}
function layout() {
  const w = innerWidth, h = canvas.clientHeight || innerHeight; if (!w || !h) return;
  if (w !== W || h !== H) { W = w; H = h; aspect = w / h; VW = VH * aspect; camera.aspect = aspect; camera.position.z = DIST; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); build(aspect); }
  for (const s of S) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY + r.height / 2 - h / 2; } S[0].top = 0;
  dirty = true;
}

/* ---------- 입력 ---------- */
const ptr = { x: 0, y: 0, on: false }, sway = { x: 0, y: 0 }, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), o = new THREE.Vector3(), d = new THREE.Vector3();
addEventListener("pointermove", (e) => { ptr.x = e.clientX / W * 2 - 1; ptr.y = 1 - e.clientY / H * 2; ptr.on = e.pointerType === "mouse"; }, { passive: true });
document.addEventListener("pointerleave", () => { ptr.on = false; });
function onBoard(x, y, m) { // 화면 좌표를 기울어진 판 위의 칸으로
  ray.setFromCamera(ndc.set(x, y), camera); inv.copy(m).invert(); o.copy(ray.ray.origin).applyMatrix4(inv); d.copy(ray.ray.direction).transformDirection(inv);
  const t = (2 - o.z) / d.z; return [o.x + d.x * t, o.y + d.y * t];
}
play.toChip = (e) => onBoard(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2, S[0].m)[0] + 32;

/* ---------- 그리기 ---------- */
let f = 0, last = 0, slow = 0, frames = 0, fresh = true, on = true, ready = false; const bg = new THREE.Color(), bs = new THREE.Vector3(0, 0, 0);
function target() {
  const y = scrollY; let i = 0; while (i < S.length - 2 && y >= S[i + 1].top) i++;
  return i + clamp((y - S[i].top) / Math.max(1, S[i + 1].top - S[i].top));
}
let from = away, to = away, p = 1, free = true; // free: 소개 화면에서 스크롤을 따라가는 중
function wanted() { // 지금 화면이 원하는 장면. 무대가 필요 없으면 null
  if (play.view === "about") return scrollY < S.at(-1).top + H * .6 ? S[Math.round(f)] : null;
  if (W < 900) return null;
  const s = pages[play.page] ?? (lists[play.view] ? lists[play.view][active[play.view]] : null);
  return s && scrollY < H * 1.3 ? s : null;
}
function direct(dt) {
  const goal = target(); if (play.view === "about") { f += (goal - f) * (1 - Math.exp(-dt * 6)); if (Math.abs(goal - f) < .0005 || !free) f = goal; }
  const t = wanted(); if (!t) return false;
  if (play.view === "about" && (free || (to === t && p >= 1))) {
    free = true; const i = Math.min(Math.floor(f), S.length - 2); from = S[i]; to = S[i + 1]; p = clamp((f - i - .14) / .72); return true;
  }
  if (free) { free = false; if (p < .5) to = from; from = to; p = 1; }
  if (to !== t && p >= 1) { from = to; to = t; p = 0; }
  p = Math.min(1, p + dt * (to === t ? .8 : 2.4));
  return true;
}
function board3d(dt) {
  const vm = play.vm, bx = vm.v[3], by = vm.v[4], alive = by < 32;
  let changed = 0;
  for (let k = 0; k < 2048; k++) {
    const x = k & 63, y = k >> 6, v = y < 27 && vm.px[k] && !(x === bx && y === by) ? 1 : 0;
    if (v !== want[k]) { if (!v && !fresh && changed++ < 40) { burst(x - 31.5, 15.5 - y); if (changed < 3) ripple(x - 31.5, 15.5 - y, 1.5); } want[k] = v; }
    px[k] += (v - px[k]) * Math.min(1, dt * (v ? 9 : 16));
  }
  fresh = false; chip.needsUpdate = true;
  o.set(bx - 31.5, 15.5 - by, 2); if (bs.distanceTo(o) > 14) bs.copy(o); else bs.lerp(o, 1 - Math.exp(-dt * 26)); ball.position.copy(bs); ball.position.z = 1.9; ball.visible = alive;
  bat.position.x += (vm.v[2] - 28 - bat.position.x) * (1 - Math.exp(-dt * 30)); bat.position.y = 15.5 - 29.5; bat.position.z = 1.4;
  for (let i = 0; i < BITS; i++) { const c = chunk[i]; if (c.life <= 0) continue; c.life -= dt; c.v.z -= 62 * dt; c.v.y -= 10 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt); if (c.p.z < .6 && c.v.z < 0) { c.p.z = .6; c.v.z *= -.42; c.v.x *= .7; c.v.y *= .7; c.w.multiplyScalar(.6); }
    if (c.life <= 0) bits.setMatrixAt(i, none); else { tmp.position.copy(c.p); tmp.rotation.set(c.r.x, c.r.y, c.r.z); tmp.scale.setScalar(c.s * Math.min(1, c.life * 2)); tmp.updateMatrix(); bits.setMatrixAt(i, tmp.matrix); } }
  bits.instanceMatrix.needsUpdate = true;
}
function render(t) {
  requestAnimationFrame(render);
  const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
  const show = !!W && !document.hidden && direct(dt); if (show !== on) { on = show; canvas.style.visibility = on ? "" : "hidden"; if (!on) { S.forEach((s) => s.video?.pause()); if (play.view !== "about") { free = false; from = to = away; p = 1; } root.classList.remove("on-dark"); } }
  root.classList.toggle("past", !on || (play.view === "about" ? scrollY > S.at(-1).top + H * .2 : scrollY > ((pages[play.page] ?? lists[play.view]?.[0] ?? S[0]).at === "page" ? pages[play.page].el.offsetHeight : H) - 90));
  if (!on) return;
  const a = from, b = to;
  load(a); load(b); if (free) load(S[b.i + 1]); else lists[play.view]?.forEach(load);
  for (const s of S) if (s.video) { const near = free && Math.abs(f - s.i) < .8 && !play.paused; if (near && s.video.paused) s.video.play().catch(() => {}); else if (!near && !s.video.paused) s.video.pause(); }
  const k = 1 - Math.exp(-dt * 4); sway.x += ((ptr.on ? ptr.x : 0) - sway.x) * k; sway.y += ((ptr.on ? -ptr.y : 0) - sway.y) * k;
  if (!play.paused) U.uT.value += dt; U.uP.value = p; U.uK.value.set(a.kind, b.kind); U.uSide.value = b.at === "list" && a.at === "list" ? 1 : b.side; U.uRel.value.set(a.rel, b.rel);
  U.uMA.value.copy(pose(a, sway)); U.uMB.value.copy(pose(b, sway));
  const fa = face(a), fb = face(b); U.uTA.value = fa?.tex ?? blank; U.uTB.value = fb?.tex ?? blank; if (fa) U.uCA.value.copy(fa.cover); if (fb) U.uCB.value.copy(fb.cover);
  const cur = p < .5 ? a : b;
  if (ptr.on && !cur.kind) { const [x, y] = onBoard(ptr.x, ptr.y, cur.m); U.uPtr.value.set(x + U.uI.value.x / 2, y + U.uI.value.y / 2, 0); } else if (ptr.on && cur.kind === 1) { const [x, y] = onBoard(ptr.x, ptr.y, cur.m); U.uPtr.value.set(x, y, 0); } else U.uPtr.value.set(999, 999, 0);
  const q = a === S[0] ? p : b === S[0] ? 1 - p : 1; board.visible = q < .9; if (board.visible) { board.matrix.copy(S[0].m); board3d(dt); const s = clamp(1 - q * 5); ball.scale.setScalar(s); bat.scale.setScalar(s); }
  bg.copy(a.bg).lerp(b.bg, clamp(p * 1.4 - .2)); scene.background = bg; 
  { const q = cur.kind ? 0 : cur === b ? clamp((p - .55) / .45) : clamp(1 - p / .45), e = q * q * (3 - 2 * q); drop.visible = e > .001; drop.material.uniforms.uO.value = e * (cur.dark ? .55 : .3); drop.material.uniforms.uC.value.copy(cur.bg).multiplyScalar(.18);
    cur.m.decompose(drop.position, drop.quaternion, sc); drop.scale.set(sc.x * U.uI.value.x * 1.42, sc.x * U.uI.value.y * 1.5, 1); const g = sc.x * U.uI.value.x; drop.position.x += g * .06; drop.position.y -= g * .085; drop.position.z = -14; }
  root.style.setProperty("--hero", (free ? clamp(1 - f * 4) : 1).toFixed(3));
  root.style.setProperty("--stage", bg.getStyle()); root.classList.toggle("on-dark", cur.dark);
  renderer.render(scene, camera);
  if (!ready) { ready = true; play.gl = true; root.classList.remove("gl-wait"); root.classList.add("gl-on"); }
  // 느린 기기에서는 해상도부터, 그다음 그림자를 줄인다
  if (++frames > 40 && !lock) { slow += dt > .026 ? 1 : -.4; slow = Math.max(0, slow); if (slow > 24) { slow = 0; frames = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); } else if (sun.castShadow) { sun.castShadow = false; } else if (ratio > .7) { ratio = .7; renderer.setPixelRatio(ratio); } } }
}
const lock = new URLSearchParams(location.search).get("q") === "high";
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); play.flat(); });
addEventListener("resize", layout); addEventListener("load", layout); addEventListener("hashchange", () => requestAnimationFrame(layout)); new ResizeObserver(layout).observe(document.getElementById("view-about"));
root.classList.add("gl"); layout(); f = target(); if (play.view === "about") { from = S[0]; to = S[1]; } else free = false; await renderer.compileAsync(scene, camera); requestAnimationFrame(render);
window.stage = { S, U, get f() { return f; }, get p() { return p; }, set f(v) { f = v; }, renderer };
