(() => {
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- 화면 전환: #about, #portfolio, #작업이름, #play ---------- */
const views = { about: $("view-about"), portfolio: $("view-portfolio"), play: $("view-play") };
const titles = { about: "최준혁", portfolio: "작업, 최준혁", play: "게임, 최준혁" };
const projects = [...document.querySelectorAll(".project")];
let current = "", page = "";

function route(first) {
  const id = location.hash.slice(1);
  if (id === "content" && current) return;
  const project = projects.find((p) => p.id === id);
  const name = project || id === "portfolio" || id === "archive" ? "portfolio" : id === "play" ? "play" : "about";
  current = name;
  for (const k in views) views[k].hidden = k !== name;
  $("work-list").hidden = !!project;
  for (const p of projects) p.hidden = p !== project;
  document.querySelectorAll("[data-view]").forEach((a) => {
    if (a.dataset.view === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.body.dataset.view = project ? "project" : name;
  const next = project?.querySelector(".next"); $("foot").style.cssText = next ? next.style.cssText : name === "about" ? "" : "--bg:#ECEEF1;--fg:#15171C"; // 맨 아래도 위 띠와 이어지게
  document.title = project ? `${project.querySelector("h1").textContent}, 최준혁` : titles[name];
  document.querySelectorAll(".clip video").forEach((v) => { if (!v.closest(project ? "#" + project.id : `#view-${name}`)) v.pause(); });
  if (id === "archive") { $("all").open = true; $("all").scrollIntoView(); }
  else if (!first || page) scrollTo(0, 0);
  if (!first && page !== id) (project ?? $("content")).focus({ preventScroll: true });
  page = id;
  requestAnimationFrame(ground);
}

// 누른 띠와 제목이 그대로 다음 화면이 된다
let from = null;
document.addEventListener("click", (e) => { const a = e.target.closest('.bands a[href^="#"], .next a, .scene a[href^="#"]'); from = a && a.closest("li, .next, .scene"); });
if (matchMedia("(hover: hover) and (min-width: 900px)").matches) document.querySelectorAll(".bands").forEach((u) => { // 아무것도 고르지 않았을 때는 마지막에 고른 것이 넓다
  const pick = (li) => { if (li?.parentElement === u) [...u.children].forEach((x) => x.classList.toggle("on", x === li)); };
  pick(u.children[0]); u.addEventListener("pointerover", (e) => pick(e.target.closest("li"))); u.addEventListener("focusin", (e) => pick(e.target.closest("li")));
});
function move(change) {
  const old = from; from = null;
  if (!document.startViewTransition || calm.matches || document.hidden) return change();
  const name = (el, v) => { if (!el) return; const t = el.querySelector("b, h1, h2"), box = el.querySelector(".pane") ?? el; if (!el.matches(".scene")) box.style.viewTransitionName = v && "ground"; if (t) t.style.viewTransitionName = v && "name"; };
  if (old?.matches(".bands li")) old.parentElement.querySelectorAll("li").forEach((x) => x.classList.toggle("on", x === old));
  name(old, true);
  const t = document.startViewTransition(() => { name(old, ""); if (matchMedia("(hover: none), (max-width: 899px)").matches) old?.classList.remove("on"); change(); if (old) name(projects.find((p) => !p.hidden), true); });
  t.ready.catch(() => {}); // 연달아 누르면 앞의 전환은 건너뛴다
  t.finished.catch(() => {}).finally(() => projects.forEach((p) => name(p, "")));
}

/* ---------- 바탕색: 다음 작업이 올라올수록 그 색으로 이어진다 ---------- */
const lab = (hex) => { // OKLab. 노랑에서 남색으로 갈 때 가운데가 탁해지지 않는다
  const [r, g, b] = [1, 3, 5].map((k) => { const v = parseInt(hex.slice(k, k + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
};
const grounds = [...document.querySelectorAll("[data-ground]")].map((el) => { const c = getComputedStyle(el), bg = c.getPropertyValue("--bg").trim(), fg = c.getPropertyValue("--fg").trim(); return { el, bg, fg, a: lab(bg) }; });
const plain = { bg: "#ECEEF1", fg: "#15171C" }, meta = document.querySelector('meta[name="theme-color"]');
let shownBg = "", shownFg = "";
function paint(bg, fg) {
  if (bg !== shownBg) document.documentElement.style.setProperty("--bg", shownBg = bg);
  if (fg !== shownFg) { document.documentElement.style.setProperty("--fg", shownFg = fg); }
}
function ground() {
  const list = grounds.filter((g) => g.el.offsetParent);
  if (current !== "about") {
    const g = list[0] ?? plain, read = g.el?.querySelector(".read"), r = read?.getBoundingClientRect(); // 본문을 읽을 때는 머리말도 본문 바탕을 따른다
    if (r && r.top < 50 && r.bottom > 50) { const c = getComputedStyle(read); paint(c.backgroundColor, c.color); } else paint(g.bg, g.fg);
    meta.content = g.bg; return;
  }
  const H = innerHeight; let i = 0, k = 0;
  list.forEach((g, n) => { if (!n) return; const y = g.el.getBoundingClientRect().top / H, q = Math.min(1, Math.max(0, (.86 - y) / .46)); if (q > 0) { i = n - 1; k = q; } });
  const a = list[i], b = list[i + 1] ?? a, e = k * k * (3 - 2 * k), c = a.a.map((v, n) => v + (b.a[n] - v) * e);
  paint(e <= 0 ? a.bg : e >= 1 ? b.bg : `oklab(${c.map((v) => v.toFixed(4)).join(" ")})`, (e < .5 ? a : b).fg);
  list.forEach((g, n) => { const w = n === i ? 1 - e : n === i + 1 ? e : 0, o = Math.min(1, Math.max(0, (w - .45) * 3)).toFixed(2); if (g.o !== o) g.el.style.setProperty("--ink", g.o = o); });
  meta.content = (e < .5 ? a : b).bg;
}
let asked = false;
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; ground(); }); } };
addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);

// 뒤로 갔을 때는 읽던 자리로, 새로 들어갔을 때는 맨 위로
const seenAt = new Map(); let here = history.state?.k ?? 0, newest = here;
if (history.state?.k === undefined) history.replaceState({ k: here }, "");
addEventListener("hashchange", () => {
  const back = history.state?.k;
  if (back === undefined) { here = ++newest; history.replaceState({ k: here }, ""); } else { here = back; newest = Math.max(newest, back); }
  const y = back === undefined ? 0 : seenAt.get(back);
  move(() => { route(false); if (y) scrollTo(0, y); ground(); });
});
addEventListener("load", () => { history.scrollRestoration = "manual"; }); addEventListener("pagehide", () => { history.scrollRestoration = "auto"; }); // 새로 고침은 브라우저에게 맡긴다
addEventListener("scroll", () => { seenAt.set(here, scrollY); document.body.classList.toggle("scrolled", scrollY > 4); }, { passive: true });
projects.forEach((p) => { p.tabIndex = -1; });
document.querySelector(".skip").addEventListener("click", (e) => { e.preventDefault(); $("content").focus(); });
document.addEventListener("click", (e) => { // 이미 그 주소인 링크를 다시 눌렀을 때
  const a = e.target.closest('a[href^="#"]');
  if (a && a.hash === location.hash) scrollTo(0, 0);
});

/* ---------- 저장소 목록 ---------- */
const kinds = {
  web: "웹",
  game: "게임",
  app: "모바일 앱",
  tool: "개발·시스템 도구",
};
// [월, 저장소, 종류]
const repos = [
  [12, "water-path", "game"], [12, "paper-duel", "game"], [12, "long-shadow", "game"], [12, "yesterday-me", "game"], [12, "all-liars", "game"], [12, "lighthouse-keeper", "game"], [12, "one-beat", "game"],
  [12, "Kitweft", "tool"], [12, "zombie-survival", "game"], [12, "last-login-play", "game"], [12, "last-curtain-call", "game"],
  [11, "subscription_app", "app"], [11, "dalkak", "app"], [11, "last-login-demo", "game"], [11, "c-codingtest-practice", "web"], [11, "jujeom-booth", "web"], [11, "pocket-console", "app"], [11, "phone-pc-control", "app"], [11, "galaxy-camera-control", "app"], [11, "packet-trail", "game"],
  [10, "history-heroes", "game"], [10, "magic-survival-lab", "game"], [10, "memory-forge-rpg", "game"], [10, "coms-companion", "app"],
  [9, "MassCOM", "web"], [9, "coms-pc-guard", "tool"], [9, "arcade-kart-racer", "game"],
  [8, "phonemote", "game"], [8, "sigilweaver", "game"], [8, "chrona", "app"],
  [7, "naengpago", "app"], [7, "barmate", "web"], [7, "chip8-rs", "tool"], [7, "kwtop", "tool"], [7, "netlab", "web"], [7, "Project-ASCENT", "game"], [7, "invest", "web"], [7, "prdoctor-mini", "tool"],
  [6, "mincraft_server_website", "web"], [6, "debug-till-dawn", "game"], [6, "campus-romance", "game"], [6, "indie-studio-idle", "game"], [6, "kw-algorithm-lab", "web"], [6, "PRDoctor", "tool"], [6, "coms-shared-contract", "tool"], [6, "coms-worldcup", "web"], [6, "coms-tier", "web"], [6, "LogDoctor", "tool"], [6, "BugSnap", "tool"], [6, "coms-member-app", "app"], [6, "coms-gameclub", "web"], [6, "team-role-randomizer", "web"], [6, "saturday-food-club", "web"], [6, "kw-mate", "web"], [6, "rusty-alarm", "app"],
  [4, "dailycoding-final", "web"],
  [3, "gps", "web"],
];
const filter = document.querySelector(".filter");
filter.innerHTML = [["all", "전체"], ...Object.entries(kinds).map(([k, v]) => [k, v])]
  .map(([k, label]) => `<button type="button" data-kind="${k}">${label} ${k === "all" ? repos.length : repos.filter((r) => r[2] === k).length}</button>`).join("");
function showRepos(kind) {
  filter.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === kind));
  const list = repos.filter((r) => kind === "all" || r[2] === kind);
  $("months").innerHTML = [...new Set(list.map((r) => r[0]))].map((m) => `<li><h2>${m}월</h2><ul>${
    list.filter((r) => r[0] === m).map(([, n]) => `<li><a href="https://github.com/choijunhuk/${n}">${n}</a></li>`).join("")
  }</ul></li>`).join("");
}
filter.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showRepos(b.dataset.kind); });
showRepos("all");

/* ---------- 플레이 영상: 보일 때만 재생하고, 움직임이나 데이터를 아끼는 사람에게는 먼저 묻는다 ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)");
for (const box of document.querySelectorAll(".clip")) {
  const v = box.querySelector("video"), b = box.querySelector("button");
  let want = !still.matches && !navigator.connection?.saveData, seen = false;
  const sync = () => {
    if (want && seen && current !== "about" && !document.hidden) v.play().catch((e) => { if (e.name === "NotAllowedError") want = false; });
    else v.pause();
  };
  const label = () => {
    b.textContent = v.paused ? "영상 재생" : "영상 멈추기";
    b.setAttribute("aria-label", `${b.dataset.name} ${b.textContent}`);
  };
  label();
  b.hidden = false;
  v.addEventListener("play", label);
  v.addEventListener("pause", label);
  v.addEventListener("error", () => { b.hidden = true; }); // 못 트는 브라우저에서는 정지 화면만 남긴다
  b.addEventListener("click", () => {
    want = v.paused;
    if (want) { seen = true; v.scrollIntoView({ block: "nearest" }); }
    sync();
  });
  still.addEventListener?.("change", () => { if (still.matches) { want = false; sync(); } });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver((es) => { seen = es[es.length - 1].intersectionRatio >= 0.25; sync(); }, { threshold: [0, 0.25] }).observe(v);
}

/* ---------- 이메일 복사 ---------- */
$("copy").addEventListener("click", async () => {
  const b = $("copy");
  try { await navigator.clipboard.writeText("choijunhuk2007@gmail.com"); b.textContent = "복사했습니다"; $("copied").textContent = "이메일 주소를 복사했습니다"; }
  catch { b.textContent = "길게 눌러 복사해 주세요"; }
  setTimeout(() => { b.textContent = "복사"; $("copied").textContent = ""; }, 2000);
});

route(true);

/* ---------- 살아 있는 장면: 정지 그림을 먼저 보여 주고, 가까워지면 진짜로 바꾼다 ---------- */
const lively = !navigator.connection?.saveData && window.WebGL2RenderingContext && HTMLScriptElement.supports?.("importmap");
const touch = matchMedia("(pointer: coarse)").matches;
function live(host, open, ready = () => {}) {
  let demo = null, busy = false, near = false;
  const stop = () => { demo?.destroy(); demo = null; host.classList.remove("live"); ready(null); };
  const go = () => {
    if (!near || demo || busy || calm.matches || !lively) return;
    busy = true;
    open(host).then((d) => { busy = false; demo = d; if (calm.matches || !near) return stop(); host.classList.add("live"); ready(d); }).catch(() => {}); // 실패하면 정지 그림이 남는다
  };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) go(); else if (demo && touch) stop(); }, { rootMargin: "70% 0px" }).observe(host); // 폰은 화면에서 멀어지면 메모리를 돌려준다
  calm.addEventListener?.("change", () => (calm.matches ? demo && stop() : go()));
}
live($("party"), (h) => import("./party/party.js").then((x) => x.mount(h, { base: "party/", background: null })), (d) => {
  $("how").textContent = !d ? "폰을 휘둘러서 하는 파티 게임" : touch ? "판 위를 눌러 보세요" : "판 위로 마우스를 움직여 보세요";
});
live($("shadow"), (h) => import("./shadow/shadow.js").then((x) => x.mount(h, { base: "shadow/", background: "#12132B" })));
live($("dungeon"), (h) => import("./dungeon/dungeon.js").then((x) => x.mount(h, { base: "dungeon/", background: null })));
live($("island"), (h) => import("./island/island.js").then((x) => x.mount(h, { base: "island/", background: null })));

/* chip8-rs: Rust 코어를 웹으로 빌드한 것을 그대로 돌린다 (chip8/) */
{
  const box = $("machine"); let vm = null, busy = false;
  new IntersectionObserver(([e]) => {
    if (vm) return vm.run(e.isIntersecting && !calm.matches);
    if (!e.isIntersecting || busy || !window.WebAssembly) return; busy = true;
    import("./chip8/chip8.js").then((x) => x.mount(box)).then((v) => { vm = v; box.querySelector("canvas").hidden = box.querySelector(".board").hidden = false; box.querySelector("img").hidden = true; vm.run(true); }).catch(() => {});
  }).observe(box);
}

/* 사진 속 비스듬한 네모(원본 그림의 % 좌표 넷)에 el 을 맞춘다. 그림이 cover 로 잘리는 것까지 따라간다 */
function pin(img, el, quad, posX = .5, posY = .5) {
  const w = img.clientWidth, h = img.clientHeight, W = img.getAttribute("width"), H = img.getAttribute("height"); if (!w || !h) return;
  const k = Math.max(w / W, h / H), ox = img.offsetLeft + (w - W * k) * posX, oy = img.offsetTop + (h - H * k) * posY;
  const [a, b, c, d] = quad.map(([x, y]) => [ox + x / 100 * W * k, oy + y / 100 * H * k]), ew = el.offsetWidth, eh = el.offsetHeight;
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], x1 = b[0] - c[0], y1 = b[1] - c[1], x2 = d[0] - c[0], y2 = d[1] - c[1], q = x1 * y2 - x2 * y1;
  const g = (sx * y2 - x2 * sy) / q, f = (x1 * sy - sx * y1) / q;
  el.style.transform = `matrix3d(${[(b[0] - a[0] + g * b[0]) / ew, (b[1] - a[1] + g * b[1]) / ew, 0, g / ew, (d[0] - a[0] + f * d[0]) / eh, (d[1] - a[1] + f * d[1]) / eh, 0, f / eh, 0, 0, 1, 0, a[0], a[1], 0, 1].map((v) => +v.toFixed(7)).join()})`;
  return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
}

let power = () => {}, screen = () => {}, roped = false, linked = false;
/* COM's: 방문자가 보낸 글자가 LCD 에 찍힌다. 둘째 줄은 켜진 뒤 흐른 초 */
{
  const fig = $("lab"), img = fig.querySelector("img"), lcd = $("lcd"), p = lcd.getContext("2d"), input = $("lab-text"), note = $("lab-note");
  const quad = [[33.145, 9.951], [66.804, 18.819], [66.667, 29.08], [34.002, 19.954]]; let row = "Hello COMs!", sec = 0, timer = 0, clock = 0, on = true;
  const draw = () => {
    if (!on) { p.fillStyle = "#4b6426"; p.fillRect(0, 0, 984, 204); p.fillStyle = "#435a22"; for (let i = 0; i < 32; i++) p.fillRect(8 + i % 16 * 61, 8 + (i >> 4) * 98, 53, 90); return; }
    p.fillStyle = "#a8dc3c"; p.fillRect(0, 0, 984, 204); p.font = "700 74px 'Liberation Mono', 'Cascadia Mono', Consolas, Menlo, monospace"; p.textAlign = "center"; p.textBaseline = "alphabetic";
    [row, String(sec)].forEach((t, y) => { for (let x = 0; x < 16; x++) { const l = 8 + x * 61, u = 8 + y * 98; p.fillStyle = "#8eba35"; p.fillRect(l, u, 53, 90); if (t[x]) { p.fillStyle = "#14300f"; p.fillText(t[x], l + 26.5, u + 68); } } });
  };
  power = (v) => { if (v === on) return; on = v; if (v) sec = 0; draw(); };
  const fit = () => { if (!lcd.hidden) pin(img, lcd, quad); };
  img.decode?.().catch(() => {}).then(() => { lcd.hidden = $("lab-wire").hidden = $("lab-ui").hidden = false; draw(); fit(); new ResizeObserver(fit).observe(img); });
  new IntersectionObserver(([e]) => { clearInterval(clock); if (e.isIntersecting) clock = setInterval(() => { sec++; draw(); }, 1000); }).observe(fig);
  $("lab-ui").addEventListener("submit", (e) => {
    e.preventDefault(); const text = input.value; clearInterval(timer); note.textContent = "";
    if (/[^ -~]/.test(text)) { note.textContent = "이 LCD는 영어와 숫자, 기호만 찍을 수 있습니다."; return; }
    if (!text.trim()) { input.focus(); return; }
    let n = 0; row = ""; draw(); timer = setInterval(() => { row = text.slice(0, ++n); draw(); if (n >= text.length) clearInterval(timer); }, calm.matches ? 0 : 70);
  });
}

/* 마지막 로그인: 모니터를 켜면 실제 플레이 영상이 나온다 */
{
  const fig = $("desk"), img = fig.querySelector("img"), v = $("monitor"), b = $("power");
  const quad = [[64.115, 30.18], [88.876, 27.63], [87.44, 60.57], [62.5, 58.24]];
  const fit = () => { const at = getComputedStyle(img).objectPosition.split(" ").map((s) => parseFloat(s) / 100), c = pin(img, v, quad, ...at); if (c) { fig.style.setProperty("--gx", c[0] + "px"); fig.style.setProperty("--gy", c[1] + "px"); } };
  const set = (on) => { fig.classList.toggle("lit", on); b.setAttribute("aria-pressed", on); b.textContent = on ? "모니터 끄기" : "모니터 켜기"; if (on) v.play().catch(() => {}); else v.pause(); };
  b.hidden = false; fit(); new ResizeObserver(fit).observe(img); let mine = false; b.addEventListener("click", () => { mine = true; set(!fig.classList.contains("lit")); });
  screen = (on) => { if (!mine && on !== fig.classList.contains("lit")) set(on); }; // 직접 켜거나 끈 뒤에는 건드리지 않는다
  new IntersectionObserver(([e]) => { if (fig.classList.contains("lit")) e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(fig);
}

/* NetLab: 저장소의 시뮬레이션 엔진을 그대로 돌린다 (net/net.js) */
let net = null, arped = false, again = 0, shownNet = false;
const line = $("net-line"), stamp = (ms) => { const t = document.createElement("time"); t.textContent = ms.toFixed(1) + "ms"; return t; };
const see = new IntersectionObserver(([e]) => { net?.run(e.isIntersecting); shownNet = e.isIntersecting; ping1(); }, { threshold: 0.35 });
const ping1 = () => { if (!shownNet || !net || net.used || (roped && !linked)) return; net.used = true; setTimeout(() => net?.ping(), roped ? 250 : 700); };
live($("net"), (h) => import("./net/net.js").then((x) => document.fonts.ready.then(() => x.mount(h, {
  onEvent(e, ms) {
    if (e.kind === "arp") arped = true;
    if (e.done) line.textContent = arped ? `응답까지 ${ms.toFixed(1)}ms. 주소를 먼저 묻느라 오래 걸렸습니다.` : `응답까지 ${ms.toFixed(1)}ms. 이번에는 주소를 알고 있어서 바로 갔습니다.`;
    else if (e.fail) line.textContent = "응답이 없습니다. 라우터 다음 선이 빠져 있습니다.";
    else line.replaceChildren(stamp(ms), ` ${e.from}에서 ${e.to}로  ${e.kind === "arp" ? `“${e.text}”` : `${e.text === "핑" ? "핑" : "핑 응답"}, TTL ${e.ttl}`}`);
  },
  onState(s) {
    $("net-ping").disabled = s.playing; $("net-plug").textContent = s.cut ? "선 꽂기" : "선 뽑기";
    if (s.playing) return; if (arped && !s.cut && !again) again = setTimeout(() => { arped = false; net?.ping(); }, 2200); else arped = false;
  },
}))), (d) => {
  net = d; arped = false; clearTimeout(again); again = 0; $("net-ui").hidden = !d; see.disconnect();
  if (d) { line.textContent = "PC1에서 서버1로 핑을 보냅니다."; see.observe($("net")); }
});
$("net-ping").addEventListener("click", () => { clearTimeout(again); again = 1; arped = false; net?.ping(); });
$("net-plug").addEventListener("click", () => { clearTimeout(again); again = 1; net.plug(net.cut); if (!net.playing) { arped = false; net.ping(); } });

/* 소개의 장면들을 잇는 선 (cable.js). 꽂히면 LCD 가 켜지고 첫 핑이 나간다 */
if (!calm.matches && lively) import("./cable.js").then(({ cable }) => {
  const [hero, coms, web, low] = document.querySelectorAll("#view-about > .scene"), pic = (id) => $(id).querySelector("img"), wide = () => innerWidth >= 900, side = (x) => (wide() ? x : -16);
  const usb = '<rect x="-4" y="-8" width="22" height="16" rx="3.5" fill="#E9DFCB"/><rect x="-4" y="-8" width="22" height="6" rx="3" fill="#FFF9EC"/><rect x="17" y="-6" width="14" height="12" rx="1.5" fill="#AEB6C2"/><rect x="17" y="-6" width="14" height="4.5" rx="1.5" fill="#D8DEE7"/>';
  const lan = (c) => `<rect x="-5" y="-7" width="13" height="14" rx="3" fill="${c}"/><rect x="7" y="-9" width="22" height="18" rx="3" fill="#E4EBF2"/><rect x="7" y="-9" width="22" height="7" rx="3" fill="#FFFFFF"/><rect x="13" y="-12" width="12" height="4" rx="1.5" fill="#B9C6D4"/>`;
  roped = true;
  cable($("view-about"), [
    { name: "one", plug: usb, plugged: (on) => power(on), by: ({ top, H }) => top(coms) + H * .68, path: ({ W, k, spot, top, bottom }) => {
      const a = wide() ? spot(pic("party"), .02, .7) : spot(pic("party"), .16, .89), b = spot(pic("lab"), .1, .39), m = side(Math.min(32, a[0])), e = bottom(hero), t = top(coms), g = t - e;
      return [a, [a[0] - 50 * k, a[1] + 16 * k], [m - 4, a[1] + 110 * k], [m, e], [W * .1, e + g * .5], [W * .3, e + g * .74], [W * .44, e + g * .46], [W * .36, e + g * .06], [W * .24, e + g * .3], [W * .1, t - g * .02], [m, t + g * .24], [m, b[1] - 60 * k], [m + 20 * k, b[1] + 6 * k], b];
    } },
    { name: "two", plug: lan("#C8432E"), plugged: (on) => { linked = on; ping1(); }, by: ({ top, H }) => top(web) + H * .56, path: ({ W, k, spot, top }) => {
      const a = spot(pic("lab"), .975, .7), b = wide() ? spot(pic("net"), .37, .365) : spot(pic("net"), .56, .315), t = top(web), x = Math.min(W - 26, a[0] + 90 * k);
      if (!wide()) return [a, [W + 4, a[1] + 60 * k], [W - 14, t - 190 * k], [W * .55, t - 130 * k], [W * .4, t - 60 * k], [W * .7, t - 10 * k], [W + 18, t + 50 * k], [W + 18, b[1] - 60 * k], [W - 10, b[1] + 2], b];
      return [a, [x, a[1] + 40 * k], [x + 10, a[1] + 260 * k], [W * .82, t - 150 * k], [W * .62, t - 120 * k], [W * .56, t + 30 * k], [W * .5, b[1] - 210 * k], [b[0] + 20 * k, b[1] - 130 * k], b];
    } },
    { name: "three", plug: lan("#0F2338"), plugged: (on) => screen(on), by: ({ top, H }) => top(low) + H * .5, // 모니터 윗변 뒤로 들어간다
      clip: ({ W, spot }) => { const a = spot(pic("desk"), .625, .295), b = spot(pic("desk"), .895, .258); return [[-60, 0], [W + 60, 0], [W + 60, b[1]], b, a, [-60, a[1]]]; },
      path: ({ W, k, spot, top }) => {
        const a = wide() ? spot(pic("net"), .865, .66) : spot(pic("net"), .74, .85), b = spot(pic("desk"), .765, .31), t = top(low), x = wide() ? W - 30 : W + 16;
        return [a, [x - 20 * k, a[1] + 10 * k], [x, a[1] + 140 * k], [x, t - 220 * k], [W * .8, t - 160 * k], [b[0] - 190 * k, t - 60 * k], [b[0] - 160 * k, b[1] - 170 * k], [b[0] + 4 * k, b[1] - 110 * k], b];
      } },
  ]);
}).catch(() => { roped = false; power(true); });
})();
