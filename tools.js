// 물건들이 함께 쓰는 손도구
import * as T from "three";
import { Kit, paint, picture, screen } from "./kit.js";

export const D = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), mono = "ui-monospace, Consolas, Menlo, 'Liberation Mono', monospace";
export const ease = (a, b, dt, k = 8) => a + (b - a) * (1 - Math.exp(-dt * k));

/** 필요할 때만 받아서 도는 영상 화면 */
export function film(src, still) {
  const t0 = picture(still), url = src, v = document.createElement("video"); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none", crossOrigin: "anonymous" });
  let tex = null, on = false;
  return { first: t0, attach(mat) { this.mat = mat; }, run(want) {
    if (want === on) return; on = want;
    if (!want) return v.pause();
    if (!tex && !this.waiting) { this.waiting = true; v.src ||= url; v.addEventListener("playing", () => { const swap = () => { tex ??= Object.assign(new T.VideoTexture(v), { colorSpace: T.SRGBColorSpace }); tex.needsUpdate = true; this.mat.emissiveMap = tex; this.mat.needsUpdate = true; }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(swap) : setTimeout(swap, 120); }, { once: true }); /* 첫 장이 온 뒤에 바꿔야 검은 화면이 끼지 않는다 */ }
    v.play().catch(() => { on = false; });
  }, ready() { if (!v.src) { v.preload = "auto"; v.src = url; } }, get live() { return on && !v.paused; }, video: v };
}
/** 모니터: 화면 가운데 높이를 돌려준다 */
export function monitor(k, w, h, { at = [0, 0, 0], c = "#23262a", stand = "#c4c9cc", lift = 1.1, chin = .16 } = {}) {
  const [x, y, z] = at, cy = y + lift + h / 2 + chin;
  k.box(w + .24, h + .16 + chin, .2, { c, r: .42, rad: .09, seg: 3, at: [x, cy - chin / 2, z], mid: true }).box(w * .62, h * .5, .34, { c, r: .5, rad: .14, at: [x, cy - .2, z - .2], mid: true })
    .box(.72, lift + h * .4, .16, { c: stand, r: .32, m: .9, rad: .05, at: [x, y + .08, z - .42] }).box(2.5, .1, 1.9, { c: stand, r: .3, m: .9, rad: .05, at: [x, y, z - .2] });
  return V(x, cy, z + .104);
}
export function keys(k, w, d, rows, cols, { at, c = "#2b2f34", r = .6, h = .1, tilt = 0 }) { const [x, y, z] = at, cw = w / cols, cd = d / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (j === rows - 1 && i > 2 && i < cols - 4) { if (i === 3) k.box(cw * (cols - 7) - .05, h, cd - .05, { c, r, rad: .025, seg: 1, at: [x, y + (rows - 1 - j) * tilt, z - d / 2 + (j + .5) * cd] }); continue; } k.box(cw - .05, h, cd - .05, { c, r, rad: .025, seg: 1, at: [x - w / 2 + (i + .5) * cw, y + (rows - 1 - j) * tilt, z - d / 2 + (j + .5) * cd] }); } }
/** 노트북. 화면 판을 돌려준다 */
export function laptop(g, k, w, h, map, { at = [0, 0, 0], c = "#b9bec2", m = .85, r = .36, lean = 14, kc = "#1d2023" } = {}) {
  const [x, y, z] = at, d = h * .98 + .2;
  k.box(w + .3, .16, d, { c, m, r, rad: .07, seg: 3, at: [x, y + .03, z] }).box(w * .9, .02, d * .46, { c: kc, r: .7, rad: .01, at: [x, y + .185, z - d * .16] });
  keys(k, w * .88, d * .43, 5, 14, { at: [x, y + .19, z - d * .16], c: kc, h: .045 }); k.box(w * .34, .008, d * .28, { c, m, r: r * .7, rad: 0, at: [x, y + .19, z + d * .28] });
  const p = new T.Group(); p.position.set(x, y + .17, z - d / 2 + .04); p.rotation.x = -lean * D; const l = new Kit().box(w + .3, h + .34, .11, { c, m, r, rad: .05, seg: 3 }).box(w + .22, h + .26, .02, { c: "#101215", r: .3, rad: .01, at: [0, .04, .05] }).mesh();
  const s = screen(w, h, map); s.position.set(0, h / 2 + .19, .072); p.add(l, s); g.add(p); return { s, lid: p };
}
export const cable = (k, pts, c = "#20242a", rad = .075) => k.tube(pts, rad, { c, r: .55, n: 72 });


export const F = (s, b = 700) => `${b} ${s}px 'Pretendard Variable', Pretendard, "Noto Sans KR", sans-serif`;
/** 바뀔 때만 다시 그리는 판. key 가 같으면 아무 일도 하지 않는다 */
export function board(w, h, draw) { let last; const tex = paint(w, h, () => {}), p = tex.image.getContext("2d"); return { tex, set(key, ...a) { if (key === last) return false; last = key; p.save(); draw(p, w, h, ...a); p.restore(); tex.needsUpdate = true; return true; } }; }
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), go = (c, a, d) => { const k = clamp((c - a) / d); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
