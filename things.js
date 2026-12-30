// 책상 위의 물건들. 원점은 자리 가운데의 책상 면, 1 은 10cm 쯤
import * as T from "three";
import { Kit, round, paint, picture, screen, print } from "./kit.js";
import { D, V, ease, film, monitor, keys, laptop } from "./tools.js";
import { phonemote, coms, netlab, chip8, review } from "./acts.js";
import { turbo } from "./track.js";
import { barmate } from "./bar.js";
import { tale } from "./tales.js";

/* ---------- Kitweft ---------- */
function kitweft() {
  const g = new T.Group(), k = new Kit(), { s } = laptop(g, k, 7.6, 5.18, picture("img/kitweft.webp"), { at: [0, 0, .3], c: "#6a7076", r: .4, lean: 17 }), told = tale("kitweft", s, 7.6, 5.18); g.add(k.mesh()); return { g, run: (on, dt, t, k, c) => told(on, k, c) };
}
/* ---------- 심야접속: 옛 단말기 ---------- */
function packet() {
  const g = new T.Group(), k = new Kit(), c = "#5d6a64"; k.box(6.4, 4.6, 3.2, { c, r: .56, rad: .34, seg: 5, at: [0, .7, -1.2] }).box(5.2, 3.6, 1.6, { c, r: .6, rad: .3, seg: 4, at: [0, 1.1, -3.2] }).box(3.6, .5, 2.6, { c: "#4b5651", r: .6, rad: .12, at: [0, .26, -1.2] }).box(5, .3, 3.2, { c: "#4b5651", r: .6, rad: .12, at: [0, 0, -1.2] }).box(5.72, 3.5, .1, { c: "#1a1f1d", r: .4, rad: .05, at: [0, 1.36, .4] });
  const s = screen(5.3, 2.98, picture("img/packet.webp"), { rad: .2, glass: .12, glow: 1.15 }), p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.012 * (p.getX(i) ** 2 + p.getY(i) ** 2) * .4); s.position.set(0, 3.13, .53); g.add(s);
  for (let i = 0; i < 3; i++) k.cyl(.13, .13, .12, { c: "#1a1f1d", r: .5, rot: [90, 0, 0], at: [1.8 + i * .42, 1.08, .4], mid: true, seg: 24 }); k.box(.1, .1, .05, { c: "#8dffb0", e: 2, rad: .02, at: [-2.6, 1.05, .41] });
  k.box(6, .34, 2.1, { c, r: .56, rad: .13, seg: 3, at: [0, .05, 2.7], rot: [5, 0, 0] }); keys(k, 5.5, 1.6, 5, 14, { at: [0, .3, 2.7], c: "#c7cfc8", h: .2, tilt: .028 }); g.add(k.mesh()); const told = tale("packet", s, 5.3, 2.98, { rad: .2, glass: .12, glow: 1.1 }); return { g, run: (on, dt, t, k, c) => told(on, k, c) };
}
/* ---------- 마지막 로그인 ---------- */
function lastlogin(w) {
  const g = new T.Group(), k = new Kit(), mv = film("video/lastlogin.mp4", "img/lastlogin-play.webp"), c = monitor(k, 6.9, 4.31, { at: [0, 0, -1.8], lift: 1, c: "#1b1d20", stand: "#3a3e43" }), s = screen(6.9, 4.31, mv.first, { glow: 1.05 }); s.position.copy(c); mv.attach(s.material); g.add(s);
  k.box(5.2, .16, 1.8, { c: "#26292d", r: .5, rad: .06, at: [-.4, 0, 2.2] }); keys(k, 4.9, 1.55, 5, 14, { at: [-.4, .16, 2.2], c: "#34383d", h: .13 });
  k.box(.75, .3, 1.15, { c: "#26292d", r: .42, rad: .14, seg: 4, at: [3, 0, 2.3] });
  const f = new T.Shape(); f.moveTo(-1.3, .85); f.lineTo(0, -.15); f.lineTo(1.3, .85); k.box(2.64, .05, 1.74, { c: "#d9cfb8", r: .8, rad: .02, rot: [0, 24, 0], at: [5.1, 0, 1.4] }).add(new T.ExtrudeGeometry(f, { depth: .02, bevelEnabled: false }), { c: "#cbbfa5", r: .82, rot: [-90, 0, 24], at: [5.1, .05, 1.4] }).cyl(.2, .2, .05, { c: "#7c1a24", r: .4, at: [5.16, .06, 1.3], seg: 28 });
  k.lathe([[0, .1], [.62, .1], [.7, 0], [.76, .06], [.8, 1.5], [.76, 1.54], [.71, 1.5], [.68, .2], [0, .2]], { c: "#39505e", r: .3, at: [5.2, 0, -1.3] }).add(new T.TorusGeometry(.42, .1, 14, 30, Math.PI * 1.05), { c: "#39505e", r: .3, at: [5.96, .8, -1.3], rot: [0, 0, -87] }).cyl(.7, .7, .02, { c: "#120a06", r: .12, at: [5.2, 1.2, -1.3] }); g.add(k.mesh());
  const told = tale("last-login", s, 6.9, 4.31); return { g, video: mv, run(on, dt, t, k, c) { mv.run(on && !w.calm && k < 1); return told(on, k, c) || mv.live; } };
}

/* ---------- 게임 열 상자 ---------- */
export const GAMES = [["last-login", "마지막 로그인", "img/lastlogin-play.webp", "#17181c", "#F4ECDD"], ["long-shadow", "긴 그림자", "img/g-long-shadow.webp", "#1d1e3a", "#F3EBDD"], ["one-beat", "한 박자", "img/g-one-beat.webp", "#5c1218", "#F7ECE4"], ["yesterday-me", "어제의 나", "img/g-yesterday-me.webp", "#4a2a66", "#F6EAF7"], ["paper-duel", "종이 결투", "img/g-paper-duel.webp", "#11504b", "#F6EBD3"], ["all-liars", "모두 거짓말", "img/g-all-liars.webp", "#1d3129", "#F0DFB8"], ["lighthouse-keeper", "등대지기", "img/g-lighthouse-keeper.webp", "#173a5a", "#E9F2F8"], ["water-path", "물길", "img/g-water-path.webp", "#dfe9dc", "#1c3324"], ["gap-post", "틈새 우편", "img/g-gap-post.webp", "#1f6f6b", "#F8EEDC"], ["snowline", "눈금", "img/g-snowline.webp", "#c98a57", "#23160c"]];
function games(w) {
  const g = new T.Group(), k = new Kit(), bw = 2.52, bh = 2.22, bd = .6; k.box(14, .5, 2.2, { c: "#23262b", r: .5, rad: .07, at: [0, 0, 1.4] }).box(14, 3.3, 2, { c: "#23262b", r: .5, rad: .07, at: [0, 0, -.9] }).box(14, .12, .1, { c: "#3a3f46", r: .4, rad: .03, at: [0, .5, 2.4] }).box(14, .12, .1, { c: "#3a3f46", r: .4, rad: .03, at: [0, 3.3, .02] });
  k.box(.16, 3.4, .16, { c: "#3a3f46", r: .4, m: .6, rad: .04, at: [-6.7, 3.3, -1.6] }).box(.16, 3.4, .16, { c: "#3a3f46", r: .4, m: .6, rad: .04, at: [6.7, 3.3, -1.6] }).box(13.6, .16, .5, { c: "#3a3f46", r: .4, m: .6, rad: .06, at: [0, 6.6, -1.4] }).box(13, .03, .3, { c: "#ffe2b8", e: 2.4, rad: 0, at: [0, 6.57, -1.4] }); g.add(k.mesh());
  const list = GAMES.map(([id, name, src, c, ink], i) => {
    const o = new T.Group(), art = paint(768, 676, () => {}), p = art.image.getContext("2d"), draw = (im) => { p.fillStyle = c; p.fillRect(0, 0, 768, 676); if (im) { const s = Math.max(768 / im.width, 520 / im.height), W = im.width * s, H = im.height * s; p.save(); p.beginPath(); p.rect(0, 0, 768, 520); p.clip(); p.drawImage(im, (768 - W) / 2, (520 - H) / 2, W, H); p.restore(); } p.fillStyle = ink; p.font = "700 84px 'Pretendard Variable', sans-serif"; p.textBaseline = "middle"; p.fillText(name, 34, 602); art.needsUpdate = true; w.touch(); }; draw();
    const im = new Image(); im.onload = () => (document.fonts?.ready ?? Promise.resolve()).then(() => draw(im)); im.src = src;
    const f = print(bw - .02, bh - .02, art, { rough: .38 }); f.position.z = bd / 2 + .004; f.castShadow = false; o.add(new Kit().box(bw, bh, bd, { c, r: .45, rad: .03, mid: true }).mesh(), f); const top = i < 5, x = (i % 5 - 2) * 2.74; o.userData = { x, y: (top ? 3.3 : .5) + bh / 2 + .06, z: top ? -.62 : 1.72, k: 0, id }; o.position.set(x, o.userData.y, o.userData.z); o.rotation.x = -.13; g.add(o); w.pick.push([o, () => w.game?.(id), "play", true]); return o; });
  let chosen = null; w.lift = (id) => { chosen = id; w.touch(); };
  return { g, boxes: list, run(on, dt) { let mv = false; for (const o of list) { const u = o.userData, to = on && u.id === chosen ? 1 : 0; if (Math.abs(u.k - to) > .002) { u.k = ease(u.k, to, dt, 7); mv = true; o.position.set(u.x * (1 - u.k * .1), u.y + u.k * .34, u.z + u.k * 1.5); o.rotation.x = -.13 + u.k * .06; } } return mv; } };
}

/* ---------- 책상 끝: 빈 의자와 카드 한 장 ---------- */
function contact(w) {
  const g = new T.Group(), k = new Kit(), wood = "#c39a66", y = -7.4; // 의자
  const seat = (o) => k.add(o.g, { r: .55, c: wood, ...o }); k.box(4.4, .34, 4.2, { c: wood, r: .5, rad: .16, seg: 4, at: [0, -3.1, -8.2] }).box(4.3, 1.5, .3, { c: wood, r: .5, rad: .14, seg: 4, at: [0, .9, -10.5], rot: [-9, 0, 0] });
  for (const x of [-1.8, 1.8]) k.tube([[x * 1.12, y, -6.4], [x, -3.2, -6.7], [x, -2.95, -8], [x, -2.9, -10], [x * 1.02, -.4, -10.4], [x * 1.02, 2.2, -10.85]], .13, { c: "#c9ced1", m: .95, r: .24, n: 80, seg: 14 }).tube([[x, -2.9, -9.6], [x * 1.1, -4, -10.2], [x * 1.18, y, -11]], .13, { c: "#c9ced1", m: .95, r: .24, n: 40, seg: 14 });
  const CW = 7.8, CH = 4.7, PW = 1660, PH = 1000, LX = 96, F = "'Pretendard Variable', Pretendard, sans-serif", TXT = [["이메일", "choijunhuk2007@gmail.com", 560], ["GitHub", "choijunhuk", 676], ["Instagram", "jh__k77", 792], ["solved.ac", "megasonics", 908]], wide = [];
  const card = paint(PW, PH, () => {}), p = card.image.getContext("2d"), drawCard = (mark) => { p.fillStyle = "#f7f6f3"; p.fillRect(0, 0, PW, PH); p.fillStyle = "#171c21"; p.font = `700 190px ${F}`; p.fillText("최준혁", LX - 6, 250); p.font = `500 50px ${F}`; p.fillStyle = "#3f474e"; p.fillText("광운대학교 컴퓨터정보공학부, COM's 회장", LX, 366); TXT.forEach(([a, b, y], i) => { p.font = `500 46px ${F}`; p.fillStyle = "#59626a"; p.fillText(a, LX, y); p.font = `600 60px ${F}`; p.fillStyle = "#171c21"; p.fillText(b, LX + 270, y); wide[i] = p.measureText(b).width; p.fillRect(LX + 270, y + 16, wide[i], 3); });
    if (mark != null) { p.font = `700 46px ${F}`; p.fillStyle = mark ? "#1d6b3a" : "#a5330f"; p.fillText(mark ? "복사했습니다" : "복사하지 못했습니다", LX + 270 + wide[0] + 40, 556); } card.needsUpdate = true; w.touch(); }; drawCard(); w.stamp = drawCard;
  const lay = new T.Group(); lay.rotation.y = -24 * D; lay.position.set(1.3, 0, .55); lay.add(new Kit().box(CW, .07, CH, { c: "#f6f5f2", r: .7, rad: .025 }).mesh()); const f = print(CW - .02, CH - .02, card, { rough: .74 }); f.rotation.x = -90 * D; f.position.y = .074; lay.add(f);
  const corner = (x, y) => lay.localToWorld(V((x / PW - .5) * CW, .08, (y / PH - .5) * CH)), lines = () => { lay.updateWorldMatrix(true, false); return TXT.map(([, , y], i) => [[LX - 14, y - 66], [LX + 284 + wide[i], y - 66], [LX - 14, y + 30], [LX + 284 + wide[i], y + 30]].map((q) => corner(...q))); };
  // 책상 끝의 창
  const X = 11.5, sky = paint(8, 512, (p, W, H) => { const q = p.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#4a5f92"); q.addColorStop(.42, "#a98ba4"); q.addColorStop(.68, "#f0a878"); q.addColorStop(.86, "#ffd9a0"); q.addColorStop(1, "#ffe9c4"); p.fillStyle = q; p.fillRect(0, 0, W, H); }), pane = new T.Mesh(new T.PlaneGeometry(21, 19), new T.MeshBasicMaterial({ map: sky, fog: false })); pane.material.color.setScalar(1.15); pane.rotation.y = -90 * D; pane.position.set(X + .3, 4.4, -2.5); g.add(pane);
  const fr = { c: "#2a2d36", r: .6, rad: .04, seg: 1 }; for (const z of [-13, -6, 1, 8]) k.box(.5, 19.6, .42, { ...fr, at: [X, -5.4, z] }); for (const y of [-5.4, 2.2, 8.4, 13.8]) k.box(.5, .42, 21.4, { ...fr, at: [X, y, -2.5] }); k.box(1.6, .3, 22, { ...fr, at: [X - .3, -5.6, -2.5] });
  g.add(lay, k.mesh()); return { g, lines, run: () => false };
}
export const build = { phonemote, coms, netlab, chip8, "ai-review": review, turbo, barmate, kitweft, packet, "last-login": lastlogin, play: games, contact };
