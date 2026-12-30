import { repos, kinds } from "./repos.js";
import { tap, mute, muted } from "./sound.js";
const $ = (id) => document.getElementById(id), root = document.documentElement, body = document.body;
const quiet = matchMedia("(prefers-reduced-motion: reduce)"), stops = [...document.querySelectorAll(".stop")], ids = stops.map((s) => s.dataset.stop), says = stops.map((s) => s.querySelector(".say")), labels = [...document.querySelectorAll("#labels li")];
const deepBox = $("deep"), path = $("path"), haze = $("haze"), works = [...document.querySelectorAll(".work")];
const mapBox = $("map"), GL = () => root.classList.contains("gl"), tall = () => innerWidth < innerHeight;
let world = null, deep = null, map = false, article = null, steps = [], vm = null;

/* ---------- 저장소 목록, 메일 복사 ---------- */
{
  const f = document.querySelector(".filter"), all = Object.entries({ all: "전체", ...kinds }); f.innerHTML = all.map(([k, v]) => `<button type="button" data-kind="${k}">${v} ${k === "all" ? repos.length : repos.filter((r) => r[2] === k).length}</button>`).join("");
  const show = (kind) => { f.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === kind)); const l = repos.filter((r) => kind === "all" || r[2] === kind); $("months").innerHTML = [...new Set(l.map((r) => r[0]))].map((m) => `<li><h2>${m}월</h2><ul>${l.filter((r) => r[0] === m).map(([, n]) => `<li><a href="https://github.com/choijunhuk/${n}">${n}</a></li>`).join("")}</ul></li>`).join(""); };
  f.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.kind); }); show("all");
  $("copy").addEventListener("click", async () => { const s = $("copied"); try { await navigator.clipboard.writeText("choijunhuk2007@gmail.com"); s.textContent = "이메일 주소를 복사했습니다"; world?.stamp(true); } catch { s.textContent = "복사하지 못했습니다. choijunhuk2007@gmail.com"; world?.stamp(false); } setTimeout(() => { s.textContent = ""; world?.stamp(null); }, 2600); });
}

/* ---------- 게임 고르기 ---------- */
const games = [...document.querySelectorAll("#games li")];
function pickGame(id) { for (const li of games) { const on = li.dataset.game === id; li.classList.toggle("on", on); li.querySelector("button").setAttribute("aria-pressed", on); } world?.lift(id); }
games.forEach((li) => li.querySelector("button").addEventListener("click", () => pickGame(li.dataset.game)));

/* ---------- 스크롤이 곧 길이다 ---------- */
const topOf = (i) => stops[i].offsetTop, HOME = { me: ids.indexOf("contact"), archive: 0 }, homeOf = (id) => HOME[id] ?? Math.max(0, ids.indexOf(id));
function along() { let i = 0; while (i < stops.length - 1 && topOf(i + 1) <= scrollY + 1) i++; const a = topOf(i), b = i < stops.length - 1 ? topOf(i + 1) : a + 1; return Math.min(stops.length - 1, i + Math.max(0, (scrollY - a) / (b - a))); }
const goTo = (i, fly) => { scrollTo({ top: topOf(i), behavior: "instant" }); if (world && fly) world.hop(i); };
const ticks = [...document.querySelectorAll("nav u")]; // 메뉴 밑의 금: 하나가 물건 하나
function onScroll() { if (!world || deep || map) return; const p = along(); world.scroll(quiet.matches ? Math.round(p) : p); }
addEventListener("scroll", onScroll, { passive: true });

const CHIP = ids.indexOf("chip8"), CARD = ids.indexOf("contact"); let played = false;
const runs = (d, p) => !document.hidden && !map && (d === "chip8" ? !quiet.matches || played : !d && !quiet.matches && Math.abs(p - CHIP) < .7); // 움직임 줄이기에서는 직접 만진 뒤에만 돈다
let ink = ""; const setInk = (v) => { if (v !== ink) body.dataset.ink = ink = v; };
const tone = (c) => { const x = Math.min(...c), o = x < .08 ? x - 6.25 * x * x : .04; c = c.map((v) => v - o); const m = Math.max(...c); if (m >= .76) { const n = 1 - .0576 / (m - .52); c = c.map((v) => v * n / m); } return c.map((v) => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))); };
const lines = [...document.querySelectorAll("[data-line]")], hopBar = $("hop"), [prev, next] = hopBar.querySelectorAll("a"), nameOf = (i) => i === 0 ? "처음" : ids[i] === "play" ? "게임" : i === CARD ? "연락처" : stops[i].querySelector("h2").textContent;
function place(p, d, cam) { // 글은 책상에 붙어 있다. 카메라가 지나가면 물건과 함께 지나간다
  if (cam) { const f = (map || d === "archive" ? [15, 24, 45] : tone(world.hour(cam.s).bg)).join(" "); if (f !== root.f) root.style.setProperty("--fog", root.f = f); }
  const air = Math.max(world.air, world.mist * .6), away = d || map, c = away ? -9 : p, W = innerWidth, at = Math.round(p); vm?.run(runs(d, p));
  says.forEach((el, i) => {
    const far = Math.abs(i - c), o = far > .6 ? 0 : Math.min(1, Math.max(0, 1.75 - far * 4.4)) * Math.max(0, Math.min(1, 1.3 - air * 2.6)) || (i === 0 && !away && at === 0 && world.fresh ? 1 : 0); if (el.o !== o) { el.style.opacity = el.o = o; el.classList.toggle("off", o < .5); }
    if (o > 0 && i > 0 && i !== CARD && !quiet.matches) { const t = world.target(ids[i]), q = world.project(t.v), lim = (v, m) => Math.max(-m, Math.min(m, v)); el.style.translate = `${lim(q[0] - t.x, W * .5).toFixed(1)}px ${lim(q[1] - t.y, innerHeight * .4).toFixed(1)}px`; } else if (el.style.translate) el.style.translate = "";
  });
  if (tall()) { if (lines[0].style.left) lines.forEach((l) => l.removeAttribute("style")); } else if (!away && Math.abs(p - CARD) < .3) world.lines().forEach((b, i) => { const s = lines[i].style; s.left = b[0].toFixed(1) + "px"; s.top = b[1].toFixed(1) + "px"; s.width = b[2].toFixed(1) + "px"; s.height = b[3].toFixed(1) + "px"; });
  if (map && !tall() && innerHeight > 520) for (const li of labels) { const v = world.spot(li.dataset.at); v.z += 6.2; const q = world.project(v), n = li.firstElementChild.offsetWidth / 2 + 16, m = `translate(${Math.max(n, Math.min(W - n, q[0])).toFixed(1)}px,${Math.min(innerHeight - 76, q[1]).toFixed(1)}px)`; if (li.m !== m) li.style.transform = li.m = m; }
  const turn = !away && world.turning; if (body.turn !== turn) body.classList.toggle("turn", body.turn = turn);
  const own = map ? -1 : d ? ids.indexOf(d) : at; ticks.forEach((u, i) => { const on = own === i + 1; if (u.on !== on) u.classList.toggle("on", u.on = on); });
  const here = map ? "works" : d ?? ids[at]; if (body.dataset.at !== here) { body.dataset.at = here; hopNames(here); }
  setInk(map ? "light" : d ? article.dataset.ink : stops[at].dataset.ink); const hd = ink; if (body.dataset.top !== hd) body.dataset.top = hd; const side = world.sideOf(d ?? ids[at]); if (body.dataset.side !== side) body.dataset.side = side;
  const veil = map || at < 1 || at === CARD && !d && !tall() ? "0.00" : ((tall() ? 1 : .86) * Math.max(0, Math.min(1, 1.3 - Math.abs(p - at) * 3)) * (1 - Math.min(1, air * 2))).toFixed(2); if (haze.v !== veil) haze.style.setProperty("--veil", haze.v = veil);
}
function hopNames(here) { const i = ids.indexOf(here), set = (a, n) => { const ok = i >= 0 && ids[n] !== undefined && !(deep && !works.some((x) => x.id === ids[n])); a.classList.toggle("none", !ok); a.tabIndex = ok ? 0 : -1; if (ok) { a.lastElementChild.textContent = nameOf(n); a.dataset.to = n; a.href = "#" + (deep ? ids[n] : ids[n] === "play" || n === CARD ? ids[n] : n ? "at-" + ids[n] : "about"); } }; set(prev, i - 1); set(next, i + 1); }
hopBar.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a || deep) return; e.preventDefault(); e.stopPropagation(); goTo(+a.dataset.to, true); });

/* ---------- 전체 보기: 어디서든 뒤로 물러나 책상 전체를 본다 ---------- */
let chosen = null; const choose = (li) => { if (li === chosen) return; chosen?.classList.remove("on"); chosen = li ?? null; chosen?.classList.add("on"); world?.touch(); };
labels.forEach((li) => li.querySelector("a").addEventListener("focus", () => choose(li)));
const shut = () => { if (history.state?.m) history.back(); else location.hash = ""; };
$("map-back").addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); shut(); });
addEventListener("wheel", (e) => { if (map && !tall() && Math.abs(e.deltaY) > 24 && !world?.moving) shut(); }, { passive: true });

/* ---------- 다가가기와 물러나기 ---------- */
const nav = { "": 0, about: 0, play: ids.indexOf("play"), contact: CARD }, isMap = (id) => id === "works" || id === "portfolio"; stops.forEach((s, i) => { nav["at-" + ids[i]] = i; });
let seam = 0, lead = 0, lastY = 0, moved = 0; for (const n of ["wheel", "touchmove", "keydown", "pointerdown"]) addEventListener(n, () => { moved = performance.now(); }, { passive: true, capture: true }); // 이어서 넘어온 방향, 첫머리 위의 여백
let click = false, waiting = 0, inside = 0, focusBack = null, dawn = false;
function route(first) {
  const id = decodeURIComponent(location.hash.slice(1)), w = works.find((x) => x.id === id), clicked = click, was = deep, wasMap = map; click = false;
  if (id === "path") return;
  if (!was && !wasMap) focusBack = document.activeElement?.closest?.("a[href]");
  map = isMap(id); deep = w ? id : null; article = w ?? null; root.classList.toggle("deep", !!w); root.classList.toggle("map", map); deepBox.hidden = !w; deepBox.setAttribute("role", "main"); path.inert = !!w || map && GL(); mapBox.inert = GL() && !map; path.hidden = !!w && !GL(); mapBox.hidden = !!w && !GL(); setFold(0);
  document.title = w ? `${w.querySelector("h1").textContent}, 최준혁` : map ? "작업, 최준혁" : "최준혁";
  if (w) {
    works.forEach((x) => { x.hidden = x !== w; }); const joined = seam; seam = 0; const prior = ids[ids.indexOf(id) - 1]; w.classList.toggle("after", GL() && works.some((x) => x.id === prior)); w.classList.toggle("quick", !!joined); lead = parseFloat(getComputedStyle(w).paddingTop) || 0; if (!GL()) lead = 0;
    const settle = () => { deepBox.scrollTop = joined < 0 ? deepBox.scrollHeight - deepBox.clientHeight - 2 : joined ? 2 : lead; lastY = deepBox.scrollTop; }; settle(); if (first) for (const t of [60, 600, 1600]) setTimeout(() => { if (deep === id && !moved) { lead = GL() ? parseFloat(getComputedStyle(w).paddingTop) || 0 : 0; settle(); } }, t); steps = [...w.querySelectorAll(".step")]; if (!GL()) scrollTo(0, 0);
    if (world) { world.enter(id); if (first) { world.jump(homeOf(id)); world.land(); } }
    w.classList.remove("in"); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add("in"))); if (!first) w.focus({ preventScroll: true }); if (id === "chip8") machine(); if (!world) setInk(w.dataset.ink);
    if (first) goTo(homeOf(id), false); recs.disconnect(); clearTimeout(waiting); waiting = setTimeout(() => w.querySelectorAll(".rec").forEach((r) => { r.seen = false; recs.observe(r); }), first || quiet.matches ? 200 : 1150);
  } else if (map) {
    if (!GL()) mapBox.scrollIntoView(); else { choose(labels.find((l) => l.dataset.at === (was ?? ids[Math.round(world?.p ?? along())])) ?? labels[0]); if (world) { world.enter("works"); if (first) world.land(); } if (!first) mapBox.focus({ preventScroll: true }); }
  } else {
    const i = nav[id] ?? 0;
    if ((was || wasMap) && !clicked) { if (world) { world.jump(along()); world.leave(); } else goTo(was ? homeOf(was) : i, false); (focusBack?.isConnected ? focusBack : path).focus({ preventScroll: true }); }
    else if (was || wasMap) { goTo(i, false); if (world) { world.jump(i); world.leave(); } path.focus({ preventScroll: true }); }
    else if (dawn && world && !quiet.matches) { dawn = false; world.morning(() => goTo(0, false)); }
    else { goTo(i, !first); if (first) world?.jump(i); else if (!world) stops[i].scrollIntoView(); }
  }
  dawn = false; vm?.run(runs(deep, world?.p ?? 0)); if (GL()) hopNames(map ? "works" : deep ?? ids[Math.round(along())]);
  document.querySelectorAll("header nav a").forEach((a) => { const h = a.hash.slice(1); if (h === "me" ? id === "me" : isMap(h) ? map : !w && !map && nav[h] === nav[id]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
  if (a.hasAttribute("data-back") && inside > 0) { e.preventDefault(); inside = 0; history.go(-(history.state?.n ?? 1)); return; }
  dawn = a.hasAttribute("data-dawn"); click = true; if (a.hash === location.hash) { e.preventDefault(); route(false); }
});
addEventListener("hashchange", () => { // 안으로 몇 번 들어왔는지 적어 두면, 책상으로 돌아갈 때 한 번에 물러난다
  const id = location.hash.slice(1), w = works.some((x) => x.id === id); if (click && w) { inside = !deep ? 1 : inside ? inside + 1 : 0; history.replaceState({ n: inside }, ""); } else { inside = history.state?.n ?? 0; if (click && isMap(id)) history.replaceState({ m: 1 }, ""); } route(false);
});
/* 폰에서는 글을 내리면 물건이 위로 접힌다 */
let folded = -1; function setFold(v) { if (v === folded) return; folded = v; root.style.setProperty("--top", (62 - 38 * v).toFixed(2)); world?.fold(v); }
$("deep").addEventListener("scroll", () => { if (!world || !steps.length) return; const v = tall(); if (v) { const q = Math.max(0, Math.min(1, (deepBox.scrollTop - lead) / (innerHeight * .3))); setFold(q * q * (3 - 2 * q)); } const y = deepBox.scrollTop + deepBox.clientHeight * (v ? .62 : .55); let i = 0; while (i < steps.length - 1 && steps[i + 1].offsetTop < y) i++; const s = steps[i], end = s.offsetTop + s.offsetHeight, span = deepBox.clientHeight * .34, k = i < steps.length - 1 ? Math.max(0, Math.min(1, (y - (end - span)) / span)) : 0; world.step(quiet.matches ? i : i + k); }, { passive: true });
path.addEventListener("focusin", (e) => { const i = stops.indexOf(e.target.closest(".stop")); if (i >= 0 && world && Math.abs(along() - i) > .4 && e.target.matches(":focus-visible")) goTo(i, true); });
/* ---------- 글은 이어진다: 끝까지 내리면 옆 작업의 첫머리로, 첫머리에서 올리면 앞 작업의 끝으로 ---------- */
let hush = 0, held2 = 0;
function pass(d) {
  const id = d > 0 ? article.querySelector(".next a")?.hash.slice(1) : lead ? ids[ids.indexOf(deep) - 1] : null; if (!id) return;
  if (!works.some((x) => x.id === id)) { click = true; location.hash = id; return; } // 마지막 작업 다음은 책상 위의 게임 선반
  history.replaceState(history.state, "", "#" + id); seam = d; route(false); hush = performance.now() + 520;
  deepBox.style.overflowY = "hidden"; clearTimeout(held2); held2 = setTimeout(() => { deepBox.style.overflowY = ""; }, matchMedia("(pointer: coarse)").matches ? 320 : 0); // 밀던 힘으로 새 글까지 지나치지 않게 한다
}
deepBox.addEventListener("scroll", () => { const y = deepBox.scrollTop, d = y - lastY; lastY = y; if (!GL() || !deep || !d || !moved || performance.now() - moved > 4000) return; if (d > 0 && y >= deepBox.scrollHeight - deepBox.clientHeight - 1) pass(1); else if (d < 0 && y <= 0) pass(-1); }, { passive: true });
deepBox.addEventListener("wheel", (e) => { if (performance.now() < hush) e.preventDefault(); }, { passive: false });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (deep) article.querySelector("[data-back]").click(); else if (map && GL()) shut(); return; }
  if (!world || e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input,[role=application],#machine")) return;
  const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key], way = side ?? { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === " " && !e.target.closest("a,button,summary") ? (e.shiftKey ? -1 : 1) : 0);
  if (map) { if (way && !tall()) { e.preventDefault(); labels[(labels.indexOf(chosen) + way + labels.length) % labels.length].querySelector("a").focus({ preventScroll: true }); } return; }
  if (deep) { const i = ids.indexOf(deep) + (side ?? 0); if (side && ids[i] && works.some((x) => x.id === ids[i])) { e.preventDefault(); click = true; location.hash = ids[i]; } return; } // 글을 읽을 때 위아래는 글을 내리고, 좌우는 옆 물건으로 간다
  const end = { Home: 0, End: stops.length - 1 }[e.key]; if (!way && end === undefined) return; e.preventDefault(); if (e.repeat && e.timeStamp - hopped < 150) return; hopped = e.timeStamp;
  const p = world.p, i = end ?? (way > 0 ? Math.floor(p + .15) + 1 : Math.ceil(p - .15) - 1); if (stops[i]) { goTo(i, true); document.activeElement?.blur?.(); }
}); let hopped = 0;

/* ---------- 재어 본 값: 실제 속도로 긋는다 ---------- */
function measure(rec) {
  cancelAnimationFrame(rec.drawing); const ms = [...rec.querySelectorAll(".m")].map((el) => ({ i: el.querySelector("i"), b: el.querySelector("b"), t: +el.dataset.t, to: +el.dataset.to, unit: el.dataset.unit, dec: +el.dataset.dec, end: el.querySelector("b").dataset.end ??= el.querySelector("b").textContent }));
  if (quiet.matches) return; const t0 = performance.now(); world?.replay();
  const f = (n) => { const s = Math.max(0, n - t0) / 1000; let more = false; for (const l of ms) { const q = Math.min(1, s / l.t); l.i.style.transform = q < 1 ? `scaleX(${q})` : ""; l.b.textContent = q < 1 && l.unit ? (l.to * q).toFixed(l.dec) + l.unit : l.end; if (q < 1) more = true; } if (more) rec.drawing = requestAnimationFrame(f); }; f(t0);
}
const recs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !e.target.seen) { e.target.seen = true; measure(e.target); } }), { threshold: .6 });

/* ---------- 물건을 직접 누르기 ---------- */
const plain = (e) => !e.target.closest("a,button,input,label,summary,canvas[tabindex],.say:not(.off) h1,.say:not(.off) p");
let held = null;
addEventListener("pointerdown", (e) => { if (!world || !plain(e)) return; const h = world.hit(e.clientX, e.clientY); if (h?.fn && (deep ?? ids[Math.round(world.p)]) === "chip8") { h.fn(h.h, 1); held = h; } });
addEventListener("pointerup", () => { if (held) { const h = held; held = null; setTimeout(() => h.fn(h.h, 0), 70); } });
addEventListener("click", (e) => { if (!world || !plain(e)) return; const h = world.hit(e.clientX, e.clientY); if (h?.fn) { if ((deep ?? ids[Math.round(world.p)]) !== "chip8") h.fn(h.h, 1); } else if (h?.id && !deep) { click = true; location.hash = h.id; } });
let mt = 0; addEventListener("pointermove", (e) => { if (!world || e.pointerType !== "mouse" || e.timeStamp - mt < 60) return; mt = e.timeStamp; const h = plain(e) ? world.hit(e.clientX, e.clientY) : null; body.style.cursor = h ? "pointer" : ""; if (map && h?.id) choose(labels.find((l) => l.dataset.at === h.id)); }, { passive: true });
const voice = $("voice"), voiced = () => { voice.setAttribute("aria-pressed", !muted()); voice.setAttribute("aria-label", muted() ? "소리 켜기" : "소리 끄기"); voice.title = voice.getAttribute("aria-label"); }; voiced(); voice.addEventListener("click", () => { mute(!muted()); voiced(); tap("switch"); });
document.addEventListener("click", (e) => { const b = e.target.closest(".again"); if (b) { const r = b.closest(".step").querySelector(".rec"); if (r) measure(r); else world?.replay(); } });

/* ---------- chip8-rs: 저장소의 Rust 코어가 책상 위의 기계 안에서 돈다 ---------- */
const box = $("machine"), tube = box.querySelector("canvas"), KEYS = { invaders: { ArrowLeft: 4, ArrowRight: 6, Space: 5 }, tetris: { ArrowLeft: 5, ArrowRight: 6, ArrowUp: 4, Space: 4, ArrowDown: 7 }, brix: { ArrowLeft: 4, ArrowRight: 6 } }; let booting = null;
const press = (k, v) => box.querySelector(`[data-${k}="${v}"]`).click(), rom = () => box.querySelector('.games [aria-pressed="true"]')?.dataset.rom;
function machine() {
  return booting ??= (async () => {
    if (!window.WebAssembly) return; const m = await import("./chip8/chip8.js"); vm = await m.mount(box); tube.hidden = box.querySelector(".board").hidden = false; box.querySelector("img").hidden = true;
    if (world) { const used = (r) => world.used([...new Set(Object.values(KEYS[r]))]); world.chipLive = true; used("invaders");
      box.querySelector(".games").addEventListener("click", (e) => { const r = e.target.dataset?.rom; if (r) { used(r); world.rom(r); } }); box.querySelector(".rules").addEventListener("click", (e) => { const r = e.target.dataset?.rule; if (r) world.rule(+r); });
      world.chipKey = (k, on) => { played = true; vm.key(k, on); world.cap(k, on); }; world.demoKey = (k, on) => vm.key(k, on); world.setRom = (r) => { played = true; press("rom", r); }; world.setRule = (r) => { played = true; press("rule", r); };
      const show = (e, on) => { const K = KEYS[rom()]?.[e.code]; if (K !== undefined) { if (on && !e.repeat) tap("key"); world.cap(K, on); } }; box.addEventListener("keydown", (e) => show(e, 1)); box.addEventListener("keyup", (e) => show(e, 0));
      box.querySelector(".pad").addEventListener("pointerdown", (e) => { const k = e.target.dataset?.key; if (k) { tap("key"); world.cap(+k, 1); setTimeout(() => world.cap(+k, 0), 160); } }); }
    vm.step(150); vm.key(5, 1); vm.step(12); vm.key(5, 0); vm.step(90); for (let i = 0; i < 16; i++) vm.step(5); // 켜 두었던 기계처럼, 한창 도는 게임에서 시작한다
    for (const n of ["pointerdown", "keydown"]) box.addEventListener(n, () => { played = true; vm.run(runs(deep, 0)); }); vm.run(runs(deep, world?.p ?? 0)); world?.touch();
  })().catch(() => {});
}
// 지나가는 동안에는 기계가 혼자 둔다. 앞에 다가서면 손을 뗀다. 규칙 이야기를 읽을 때는 스위치가 한 번씩 넘어간다
let auto = -1, flips = 0; setInterval(() => {
  if (auto >= 0) { vm.key(auto, 0); world.cap(auto, 0); auto = -1; }
  if (!vm || !world || quiet.matches || document.hidden || played) return;
  if (deep === "chip8") { if (world.at === 1) { if (++flips % 12 === 0) press("rule", box.querySelector('.rules [aria-pressed="true"]').dataset.rule === "1" ? 0 : 1); } else flips = 6; return; }
  if (deep || map || Math.abs(world.p - CHIP) > .6 || rom() !== "invaders") return; auto = [4, 5, 6, 5, 6, 5, 4, 5][Math.random() * 8 | 0]; vm.key(auto, 1); world.cap(auto, 1);
}, 260);

/* ---------- LCD, 핑, temperature ---------- */
$("lcd").addEventListener("submit", (e) => { e.preventDefault(); const t = $("lcd-text").value, n = $("lcd-note"); n.textContent = ""; if (/[^ -~]/.test(t)) { n.textContent = "이 LCD는 영어와 숫자, 기호만 찍을 수 있습니다."; return; } if (!t.trim()) return $("lcd-text").focus(); tap("key"); world?.lcd(t); n.textContent = "LCD에 띄웠습니다."; });
document.querySelectorAll(".ping").forEach((b) => b.addEventListener("click", () => { tap("ping"); world?.ping(); }));
document.querySelectorAll(".unplug").forEach((b) => b.addEventListener("click", () => { tap("plug"); world?.unplug(); }));
document.querySelectorAll(".heat").forEach((b) => b.addEventListener("click", () => { tap("switch"); world?.heat(); }));
const wired = () => { world.said = (s) => { $("net-line").textContent = s; }; world.plugged = (v) => document.querySelectorAll(".unplug").forEach((b) => { b.textContent = v ? "선 뽑기" : "선 꽂기"; }); world.heated = (v) => document.querySelectorAll(".heat").forEach((b) => { b.textContent = v === "hot" ? "temperature를 0.0으로" : "temperature를 1.0으로"; }); world.tap = tap; world.game = pickGame; };

/* ---------- 시작 ---------- */
addEventListener("load", () => { history.scrollRestoration = "manual"; });
const fallback = () => { root.classList.remove("gl"); body.classList.remove("ready"); body.dataset.top = "dark"; document.querySelectorAll("#lcd, .ping, .unplug, .heat, .again, #voice, #map-back").forEach((x) => { x.hidden = true; }); route(true); };
if (quiet.matches) document.querySelectorAll(".again").forEach((x) => { x.hidden = true; });
route(true); pickGame("long-shadow");
if (GL()) {
  const low = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  import("./world.js").then(async ({ open, GLYPHS }) => {
    await Promise.race([document.fonts?.load?.("700 40px 'Pretendard Variable'", GLYPHS + document.querySelector("#games").textContent).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    world = await open($("view"), { calm: quiet.matches, chip: tube, low }); window.space = world; wired();
    world.on(place); world.jump(deep ? homeOf(deep) : along()); if (deep || map) { world.enter(deep ?? "works"); world.land(); } pickGame("long-shadow"); booting = null; machine(); world.start(); body.classList.add("ready");
    quiet.addEventListener("change", () => world.setCalm(quiet.matches));
  }).catch((e) => { console.error(e); fallback(); });
} else fallback();
